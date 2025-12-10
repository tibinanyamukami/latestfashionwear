// server.js (combined Binance Pay + Flutterwave example)
import express from "express";
import fetch from "node-fetch";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import dotenv from "dotenv";
dotenv.config();

const app = express();
app.use(express.json());
app.use(express.static('public'));

const {
  ADMIN_PASSWORD, ENCRYPTION_KEY, DOMAIN,
  BINANCE_API_KEY, BINANCE_SECRET, BINANCE_MERCHANT_ID,
  FLUTTERWAVE_SECRET, FLUTTERWAVE_PUBLIC
} = process.env;

const STORE_FILE = path.join(process.cwd(), 'secure_store.json');
const BINANCE_API_BASE = 'https://bpay.binanceapi.com';
const FLW_API_BASE = 'https://api.flutterwave.com/v3';

/* --- AES-256-GCM helpers (demo only) --- */
function encryptJSON(obj){
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY,'utf8'), iv);
  const plaintext = JSON.stringify(obj);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag().toString('hex');
  return { iv: iv.toString('hex'), data: encrypted, tag };
}
function decryptJSON(payload){
  const iv = Buffer.from(payload.iv,'hex');
  const decipher = crypto.createDecipheriv('aes-256-gcm', Buffer.from(ENCRYPTION_KEY,'utf8'), iv);
  decipher.setAuthTag(Buffer.from(payload.tag,'hex'));
  let dec = decipher.update(payload.data, 'hex', 'utf8');
  dec += decipher.final('utf8');
  return JSON.parse(dec);
}

/* --- Admin endpoints (save / get encrypted details) --- */
app.post('/admin/save', (req,res) => {
  const { password, bankName, bankAccount, accountHolder, cryptoAddress } = req.body || {};
  if(password !== ADMIN_PASSWORD) return res.status(401).json({ error:'unauthorized' });
  const payload = { bankName, bankAccount, accountHolder, cryptoAddress, savedAt: new Date().toISOString() };
  const enc = encryptJSON(payload);
  fs.writeFileSync(STORE_FILE, JSON.stringify(enc,null,2),'utf8');
  return res.json({ ok:true });
});

app.post('/admin/get', (req,res) => {
  const { password } = req.body || {};
  if(password !== ADMIN_PASSWORD) return res.status(401).json({ error:'unauthorized' });
  if(!fs.existsSync(STORE_FILE)) return res.json({ ok:false, message:'no details' });
  const enc = JSON.parse(fs.readFileSync(STORE_FILE,'utf8'));
  const data = decryptJSON(enc);
  return res.json({ ok:true, data });
});

/* --- Binance Pay create-order --- */
function randNonce(len=32){ return crypto.randomBytes(Math.ceil(len/2)).toString('hex').slice(0,len); }
function buildBinanceSignature(method, requestPath, timestamp, nonce, bodyStr, secret){
  const prehash = `${timestamp}\n${nonce}\n${bodyStr}\n`;
  const hmac = crypto.createHmac('sha512', secret);
  hmac.update(prehash, 'utf8');
  return hmac.digest('hex').toUpperCase();
}

app.post('/binancepay/create-order', async (req,res) => {
  try {
    const { amount, currency='USDT', buyer, goodsDetails } = req.body || {};
    if(!BINANCE_API_KEY || !BINANCE_SECRET) 
      return res.status(500).json({ error:'Binance Pay not configured' });

    const merchantTradeNo = `lfw_${Date.now()}`;
    const body = {
      env: { terminalType: "WEB" },
      merchantTradeNo,
      orderAmount: Number(amount),
      currency,
      description: "Purchase from Latest Fashion Wear",
      goodsDetails: goodsDetails || [{ goodsType: "01", goodsCategory: "3000", referenceGoodsId: "SKU-001", goodsName: "Fashion Item", goodsDetail: "Item desc" }],
      returnUrl: `${DOMAIN}/success.html?provider=binancepay&trade_no=${merchantTradeNo}`,
      cancelUrl: `${DOMAIN}/cancel.html`,
      webhookUrl: `${DOMAIN}/webhooks/binancepay`
    };

    const bodyStr = JSON.stringify(body);
    const timestamp = Date.now().toString();
    const nonce = randNonce(32);
    const signature = buildBinanceSignature('POST','/binancepay/openapi/v3/order', timestamp, nonce, bodyStr, BINANCE_SECRET);

    const resp = await fetch(`${BINANCE_API_BASE}/binancepay/openapi/v3/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'BinancePay-Timestamp': timestamp,
        'BinancePay-Nonce': nonce,
        'BinancePay-Certificate-SN': BINANCE_API_KEY,
        'BinancePay-Signature': signature
      },
      body: bodyStr
    });
    const data = await resp.json();
    return res.json(data);
  } catch(err){
    console.error('create-order error', err);
    return res.status(500).json({ error: err.message });
  }
});

/* --- Flutterwave payment creation --- */
app.post('/pay/flutterwave', async (req,res) => {
  try {
    if(!FLUTTERWAVE_SECRET) return res.status(500).json({ error:'Flutterwave not configured' });
    const { amount, currency='KES', customer } = req.body || {};
    if(!amount || !customer || !customer.email) return res.status(400).json({ error:'Missing amount or customer email' });

    const tx_ref = `lfw_${Date.now()}`;
    const payload = {
      tx_ref,
      amount: Number(amount),
      currency,
      customer,
      payment_options: "card,mpesa,banktransfer,ussd",
      redirect_url: `${DOMAIN}/success.html?provider=flutterwave&tx_ref=${tx_ref}`,
      meta: { merchant_defined: true }
    };

    const r = await fetch(`${FLW_API_BASE}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${FLUTTERWAVE_SECRET}`
      },
      body: JSON.stringify(payload)
    });
    const data = await r.json();
    return res.json(data);
  } catch(err){
    console.error('flutterwave create payment error', err);
    return res.status(500).json({ error: err.message });
  }
});

/* --- Webhooks --- */
app.post('/webhooks/flutterwave', (req,res) => {
  console.log('Flutterwave webhook payload:', req.body);
  res.status(200).json({ received:true });
});

app.post('/webhooks/binancepay', (req,res) => {
  console.log('Binance Pay webhook', req.body);
  res.status(200).json({ received:true });
});

const PORT = process.env.PORT || 4242;
app.listen(PORT, ()=> console.log(`Server running on port ${PORT}`));
