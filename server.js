import express from 'express';
import fs from 'fs/promises';
import path from 'path';

const app = express();
app.use(express.json());

const DATA_FILE = path.join(process.cwd(), 'records.json');

async function readRecords(){
  try { return JSON.parse(await fs.readFile(DATA_FILE, 'utf8')); }
  catch(e){ return []; }
}
async function writeRecords(records){
  await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2));
}

function getClientIP(req){
  const xf = req.headers['x-forwarded-for'];
  if(xf) return xf.split(',')[0].trim();
  return req.socket.remoteAddress;
}

app.post('/api/location', async (req,res)=>{
  const record = {
    receivedAt: new Date().toISOString(),
    ip: getClientIP(req),
    ...req.body
  };
  const records = await readRecords();
  records.push(record);
  await writeRecords(records);
  console.log('Saved:', record);
  res.json({ok:true});
});

app.get('/records', async (req,res)=>{
  const records = await readRecords();
  let html = `<!doctype html><html><head><meta charset="utf-8"><title>Records</title>
    <style>body{font-family:Arial;padding:20px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ddd;padding:6px;font-size:13px}</style></head><body>
    <h1>Location Records</h1><table><tr><th>#</th><th>Time</th><th>Name</th><th>District</th><th>Method</th><th>IP</th></tr>`;
  records.slice().reverse().forEach((r,i)=>{
    html += `<tr><td>${i+1}</td><td>${r.receivedAt}</td><td>${r.name}</td><td>${r.district}</td><td>${r.method}</td><td>${r.ip}</td></tr>`;
  });
  html += `</table></body></html>`;
  res.send(html);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=>console.log(`Collector running on ${PORT}`));
