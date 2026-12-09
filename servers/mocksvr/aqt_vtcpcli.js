import net from 'net';
const port = process.argv[2] ?? 10002;
const host = process.argv[3] ?? '0.0.0.0';
//const sdata = Buffer.from("0가나다라대한민국서울여의도대오빌딩ABKIKSDKKKSD9999999010100010000E") ;
const socket = net.createConnection({port , host});  
socket.on('connect', function(){
	console.log('connected to server!');
	
	// 1000ms의 간격으로 banana hong을 서버로 요청
	setImmediate(()=>{
		//sdata.writeInt8(sdata.length -1);
		//socket.write(sdata);
		socket.write("000019943110120260623wrtraapd095000318878405320260623wrtraapd09500031887840530003EXTEXT10.232.184.87 TTRAKRFEPETRA1 TRAFR0000011 TRA001SR20260623095000312N 000FEP20260623095000376N 0000 00000000000000000000000080000001NN TRA000001NONE_TRAFR0 NNN 0000NNN0R TRA000002FEP N NRM0000880 10000000 01SNFEP00001 정상처리되었습니다. 00ETO0000190S050FRED R D 000134 @@");
	}, 1000);

});

// 서버로부터 받은 데이터를 화면에 출력
socket.on('data', function(chunk){
	console.log('recv:' , chunk.toString());
	// try {
	// 	chunk.write('xx',6) ;
	// } catch (error) {
	// 	console.log(error) ;
	// }
//  socket.write(Buffer.from('DAWIN')) ;
	socket.end();
});
// 접속이 종료됬을때 메시지 출력
socket.on('end', function(){
	console.log('disconnected.');
});
// 에러가 발생할때 에러메시지 화면에 출력
socket.on('error', function(err){
	console.log(err);
});
// connection에서 timeout이 발생하면 메시지 출력
socket.on('timeout', function(){
	console.log('connection timeout.');
});

process.on('SIGINT', () => socket.end( (err) => {
    if (err) console.error('연결 종료 실패:', err);
    else console.log('연결이 종료되었습니다.');
  }));