import fs from 'fs';
const d=JSON.parse(fs.readFileSync('data/locations.json')).cities;
const live=new Set(fs.readFileSync(process.argv[2],'utf8').trim().split(/\s+/).map(u=>new URL(u).pathname));
const out=[];const probs=[];
for(const c of d)for(const l of c.locations){if(!l.permalink)continue;const from=new URL(l.permalink).pathname,to=`/${c.slug}/${l.slug}/`;if(from===to)continue;if(live.has(from)){probs.push('old address is itself live: '+from+' vs '+to);continue}if(!live.has(to))probs.push('target not in sitemap: '+to);out.push([from,to])}
const dup=out.filter(([f],i)=>out.findIndex(x=>x[0]===f)!==i);
out.push(['/tasmania/','/hobart/'],['/guidelines/','/guides/']); // old state page; unsourced guidelines page
fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/redirects.json',JSON.stringify(Object.fromEntries(out),null,1)+'\n');
console.log('redirects',out.length,'duplicate sources',dup.length,'problems',probs);console.log(out.slice(0,3));console.log([...new Set(out.map(x=>x[0].split('/')[1]))]);
