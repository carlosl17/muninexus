import {diagnose} from '../lib/diagnostics.mjs';
const results=await diagnose();console.log(JSON.stringify(results,null,2));process.exitCode=results.every(r=>r.status==='connected')?0:1;
