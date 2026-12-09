<script module>
  const lvlnm = { 0: "Origin", 1: "단위", 2: "통합", 3: "정합성" };
  const typenm = { 0: "배치", 1: "실시간" };
  const proArr = {0:"tcp",1:"http",2:"udp",3:"tmax"};
  const appids = [];
  const appHist = {};
  export let aqtConfig ={};
  
  const colinfo = `
      o_stime: 원송신시간
        stime: 송신시간
        rtime: 수신시간
      svctime: 소요시간(초)
        srcip: 소스ip
      srcport: 소스port
        dstip: 목적지ip
      dstport: 목적지port
        proto: 0:"tcp",1:"http",2:"udp",3:"tmax"
       method: GET,POST...
          uri: URI 또는 서비스ID
        rcode: 응답코드
        sflag: 1.성공 2.실패
        rhead: 응답헤더
      errinfo: 에러정보  
         slen: 송신데이터길이
         rlen: 수신데이터길이
       params: 요청 parameters
      headers: 요청 headers
        sdata: 송신데이터
        rdata: 수신데이터
        cdate: 생성일시
  org_glbl_id: 원글로벌 ID
        seqno: 글로벌 ID 일련번호
      glbl_id: 글로벌 ID
      intf_id: 인터페이스 ID 
   rsp_sys_cd: 응답시스템
     log_type: 로그구분(S, T)
      tran_cd: 거래코드`;


  export function getColInfo(x) {
    return (x ? x+'\n':"") + colinfo ;
  }
  export function setHist(a,b) {
    appHist[a] = b ;
  }
  export function getHist(a) {
    return appHist[a] ;
  }

  export function getLvlnm(l) {
    return lvlnm[l];
  }
  export function getTypenm(l) {
    return typenm[l];
  }
  export function getTypes() {
    return typenm;
  }
  export function getLvls() {
    return lvlnm;
  }
  export function getPros() {
    return proArr;
  }
  export function getProNm(x) {
    return proArr[x];
  }
  export function getAppid() {
    return appids ;
  }

  export function getElapseTime(st) {
        const elapsed = Date.now() - st;
        const tot_seconds = Math.floor(elapsed / 1000);
        const min = Math.floor(tot_seconds / 60);
        const seconds = tot_seconds % 60;
        return `${min}:${String(seconds).padStart(2, '0')}`;
  }
  export class ElapseTime {

    constructor(elname) {
      this.elname = elname ;
    }
    startTimer() {
      this.startTime = Date.now();
      this.timerId = setInterval(() => this.#updateTimer(), 200);
    }

    #updateTimer() {
        const elapsed = Date.now() - this.startTime;
        const tot_seconds = Math.floor(elapsed / 1000);
        const min = Math.floor(tot_seconds / 60);
        const seconds = tot_seconds % 60;
        // console.log(this.elname,`${min}:${String(seconds).padStart(2, '0')}`);
        const el = document.getElementById(this.elname);
        if (el) {
            el.textContent = `${min}:${String(seconds).padStart(2, '0')}`;
        }
    }

    stopTimer() {
        clearInterval(this.timerId);
    }
  }
  export function trimObjectValues(obj) {
    Object.entries(obj).forEach(([key, value]) => {
      if (typeof value === 'string') {
        obj[key] = value.trimEnd();
      }
    });
    return obj; 
  }

  export async function getFirst() {
    appids.length = 0 ;
    const res = await fetch("/regapp");
    if (res.ok) {
      const rdata = await res.json();
      rdata.forEach((/** @type {any[]} */ r) => {
        if ( appids.some((a) => a.appid === r[0]) ) return ;
        appids.push( {appid:r[0], appname:r[1]} );
      });
    } else {
      throw new Error(res.statusText);
    }
    const res2 = await fetch("/aqtSetup");
    if (res2.ok) {
      aqtConfig = await res2.json();
    } else {
      throw new Error(res2.statusText);
    }

  }
  
  await getFirst() ;

</script>
<script>

</script>