
import {createPool} from 'mariadb';
import config from './dbinfo.js';
import { resolve } from 'chart.js/helpers';

const pool = createPool(config) ;

export default pool ;
export async function getPool(usercfg) { const newcfg = {...config, ...usercfg}; return createPool(newcfg) } ;

process.on('SIGINT',endProc);
process.on('SIGTERM',endProc);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve,ms) );
async function endProc(){
    try {
        await sleep(3000);
        await pool.end() ;
        aqtinfo('### db pool ended!');
        process.exit(0);
    } catch (err) {
        aqterr(err) ;
        process.exit(1);
    }
};
