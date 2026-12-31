// A nightly copy of the games, checked and squeezed. Seven are kept, one for each day of the week.  node backup.js <database> <folder>
import{DatabaseSync}from'node:sqlite';import{readFileSync,writeFileSync,rmSync,renameSync}from'node:fs';import{gzipSync}from'node:zlib';
const[,,from='/var/lib/chess/friends.db',to='/var/backups/chess']=process.argv,t=to+'/new.db';
rmSync(t,{force:true});const a=new DatabaseSync(from);a.exec('PRAGMA busy_timeout=10000');a.prepare('VACUUM INTO ?').run(t);a.close();
const b=new DatabaseSync(t),ok=b.prepare('PRAGMA integrity_check').get().integrity_check,n=b.prepare('SELECT count(*) n FROM players').get().n;b.close();if(ok!=='ok')throw Error('The copy is damaged: '+ok);
writeFileSync(t+'.gz',gzipSync(readFileSync(t)));renameSync(t+'.gz',`${to}/friends-${new Date().getDay()}.db.gz`);rmSync(t);console.log(n,'players copied');
