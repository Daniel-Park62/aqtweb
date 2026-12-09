
import { requestHttp, requestTcp } from './common.js';


async function testHttp() {

  const result = await requestHttp(
    {
      hostname: '127.0.0.1',
      port: 10004,
      path: '/test',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    },
    JSON.stringify({
      name: '홍길동'
    })
  );

  console.log(result.statusCode);
  console.log(result.body.toString());
}




async function testTcp() {
  const data = Buffer.from("000009383110120260625nwnap02t14530915a85F8njH20260625wcbsap3t14530920219300010004SBKPSB10.246.201.2                           00505686C2D6TIBSKRCBSMIBMPSBJCBSOR0000197                         M0205CBS   AS20260625145309151N145309000CBS                 N             FEP0000 SWnw0203                                                                                                                      020900020900D001  0209008MIBM001NN                 LCH098I01LCH098I0100  NNN 0000NNN0D0130209000900D001  20260625145309202193T00001848F8njH001 AW LCH098I0RLCH098I0R01N    N                                                                                                                                ETI0000190O054EMLO        120000    0100                      260625RO00031220                                                                                                                          DTI0000034YwDPkOOw7Ngnb27Wg63E1Q==        02@@");

  const result = await requestTcp(
    '127.0.0.1',
    10002,
    data
  );

  console.log(result.toString());
}


console.log("시작");
//await testHttp();

await testTcp();