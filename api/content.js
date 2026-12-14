'use strict';
const {getContent}=require('../lib/baserow');
module.exports=async function handler(req,res){if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}try{const data=await getContent();res.setHeader('Cache-Control','no-store');return res.status(200).json(data);}catch(error){console.error('Westhoff content API:',error.message);res.setHeader('Cache-Control','no-store');return res.status(503).json({error:'Betriebsdaten nicht verfügbar'});}};
