'use strict';
const net = require('node:net');
function domainSet(input) {
  const out = new Set();
  for (const raw of input.split(/\r?\n/)) {
    const row = raw.split('#')[0].trim();
    if (!row) continue;
    const tokens = row.split(/\s+/);
    const candidates = tokens.length > 1 && net.isIP(tokens[0]) ? tokens.slice(1) : tokens;
    for (const token of candidates) {
      const host = token.toLowerCase().replace(/^\*\./,'').replace(/\.$/,'');
      if (host.length <= 253 && /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(host) && !net.isIP(host)) out.add(host);
    }
  }
  return out;
}
function matches(host, domains) {
  let h = String(host).toLowerCase().replace(/\.$/,'');
  while (h) {
    if (domains.has(h)) return true;
    const dot = h.indexOf('.');
    if (dot === -1) return false;
    h = h.slice(dot + 1);
  }
  return false;
}
function toUrl(input) {
  let s = String(input).trim();
  if (!s || s.length > 8192) return null;
  if (/^https?:\/\//i.test(s)) {
    try {const u=new URL(s);return u.hostname&&!u.username&&!u.password?u.href:null;} catch{return null}
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(s) && !/^[a-z0-9.-]+:\d+(?:\/|$)/i.test(s)) return null;
  if (!/\s/.test(s) && (/^[^/]+\.[^/]+/.test(s)||/^localhost(?:[:/]|$)/.test(s))) {
    try {const u=new URL('https://'+s);return u.hostname&&!u.username&&!u.password?u.href:null;} catch{return null}
  }
  return 'https://duckduckgo.com/?q='+encodeURIComponent(s);
}
function proxyConfig(mode, endpoint) {
  if (mode === 'system' || mode === 'direct') return {mode};
  if (mode !== 'proxy') throw Error('Nieznany tryb');
  const raw=String(endpoint).trim();
  const m=raw.match(/^(http|https|socks5):\/\/([a-z0-9.-]+|\[[0-9a-f:]+\]):(\d{1,5})$/i);
  if (!m || +m[3]<1 || +m[3]>65535) throw Error('Wpisz np. socks5://127.0.0.1:1080 lub http://adres:8080 (bez loginu i hasła)');
  return {mode:'fixed_servers',proxyRules:raw,proxyBypassRules:'<-loopback>'};
}
function normalizeNextDnsId(value) {
  const id=String(value??'').trim().toLowerCase();
  if (!/^[a-f0-9]{6}$/.test(id)) throw Error('Wpisz sześć znaków identyfikatora profilu NextDNS (0-9, a-f).');
  return id;
}
function dnsConfig(mode,profile) {
  if(mode==='system')return {secureDnsMode:'automatic',secureDnsServers:[]};
  const url=mode==='nextdns'?'https://dns.nextdns.io/'+normalizeNextDnsId(profile):mode==='adguard'?'https://dns.adguard-dns.com/dns-query':null;
  if(!url)throw Error('Nieznany dostawca DNS');
  return {enableBuiltInResolver:true,secureDnsMode:'secure',secureDnsServers:[url]};
}
module.exports={domainSet,matches,toUrl,proxyConfig,normalizeNextDnsId,dnsConfig};
