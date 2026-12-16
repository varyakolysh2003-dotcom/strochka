import {cpSync} from 'node:fs'
for(const file of ['index.html','layout.css','styles.css','app.js','public']) cpSync(file,'dist/'+file,{recursive:true})
