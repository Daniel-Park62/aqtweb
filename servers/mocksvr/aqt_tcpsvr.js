#!/usr/bin/env node
// tcp 기본서버 
import Net from 'net';
import logger from '../lib/aqtLogger.js';
const logLabel = {label:'tcpsvr'};
import tmocksvrDao from '../dao/tmocksvrDao.js';
const port = process.argv[2] ?? 10002;
const svrno = process.argv[3] ?? 0;

if (svrno) {
    const orgOut = process.stdout.write;
    const orgErr = process.stderr.write;

    // stdout.write 가로채기
    process.stdout.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.trim());
        return orgOut.apply(process.stdout, arguments);
    };
    process.stderr.write = function (chunk, encoding, callback) {
        tmocksvrDao.saveLogs(svrno, chunk.trim());
        return orgErr.apply(process.stdout, arguments);
    };
}
const server = new Net.Server();
let svrnm = `Port:${port} `;

server.listen(port,'0.0.0.0', function() {
    if (svrno > 0 ) update_status(svrno) ;
    else logger.info(`Server listening on Port:${port}`,logLabel);
});

server.on('connection', function(socket) {
    logger.info('A new connection has been established.',logLabel);

    // The server can also receive data from the client by reading from its socket.
    socket.on('data', function(chunk) {
        logger.info(`Data received from client: ${chunk.toString()}`,logLabel);
		socket.write('ok');
		socket.write(chunk);
    });

    // When the client requests to end the TCP connection with the server, the server
    // ends the connection.
    socket.on('end', function() {
        logger.info('Closing connection with the client');
    });

    // Don't forget to catch error, for your own sake.
    socket.on('error', function(err) {
        logger.error(err.message,logLabel);
    });
});

async function update_status(svrno) {
    try {
            const row = await tmocksvrDao.statusUpd(svrno,2,process.pid) ;
            if (row[0].svrnm) {
                svrnm = row[0].svrnm 
                logger.info(`${svrnm} 서버 port:${port} start`,logLabel) ;
            }
        
    } catch (error) {
        logger.error(error.message,logLabel);
    }
}
async function endfunc() {
    logger.info(`${svrnm} 서버종료`,logLabel);
    if (svrno > 0) {
        try {
            await tmocksvrDao.statusUpd(svrno,0) ;
    
        } catch (error) {
            logger.error(error.message,logLabel);
        } 

    } 
    await server.close() ;
    process.exit(0);
    
}

process.on('SIGINT', endfunc);
process.on('SIGTERM', endfunc);
process.on('uncaughtException', (err) => { logger.error(err.message,logLabel);endfunc();  });