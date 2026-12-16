import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
createServer(async(req,res)=>{
 const file=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html'
 try{
 if(!/^(index.html|styles.css|layout.css|app.js|public\/[\w/-]+\.\w+)$/.test(file)) throw Error()
 const data=await readFile((process.argv[2]||'.')+'/'+file)
 res.setHeader('Content-Type',({'.css':'text/css','.js':'text/javascript','.html':'text/html; charset=utf-8','.webp':'image/webp','.woff2':'font/woff2'})[extname(file)])
 res.end(data)
 }catch{res.writeHead(404).end()}
}).listen(5173,'localhost')
