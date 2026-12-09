<svelte:window on:keydown={enterkey} />
<script>

  import { utils, writeFile } from "xlsx";
  import DetailTR2 from "../lib/DetailTR2.svelte";
  import {RSP_RST_DSCD} from "../aqtstore" ;
  import Modal from "../lib/Modal2.svelte";
  import {aqtConfig, getElapseTime } from "../lib/Common.svelte" ;
  const colinfo = `
  a.칼럼명

    tcnt	총건수
    maxt	max응답
    mint	min응답
    avgt	평균응답
    stdv	표준편차
    elaps	소요시간
    scnt	성공건수
    ncnt	정상건수

  i.칼럼명
    channel_gubun		채널구분 구분
    channel_type		채널구분 유형
    transaction_type	거래구분
    intf_id				인터페이스ID
    interface_name		인터페이스명
    department_name		부서명
    employee_number		사번
    employee_name		이름
    organization_code	기관코드
    organization_name	기관명
    business_code		업무코드
    business_name		업무명
    business_l4			업무 L4
    business_l4_name	L4 명
    req_sys_cd			송신시스템코드
    send_transaction_code	송신거래코드
    send_transaction_code_name	송신거래코드명
    rsp_sys_cd	수신시스템코드
    receive_transaction_code	수신거래코드
    receive_transaction_code_name	수신거래코드명
    ofe_type			OFE 유형
` ;
  let { curjobid=0, setMsg } = $props() ;
  let onAction ;
  let vid2 = $state("none");
  let pid2 = $state({});
  let parr2 = $state([]);
  let pidx2 = $state(0);

  let parms = $state({jobid:0, intf:"",func:"", conds:""})
  let cRow = {} ;
  let dtls = $state([]);
  let dtlsall = [];
  
  let showModal = $state(false);
  let intflist = $state([]) ;
  let typelist = $state({});
  let joblist = $state([]);
  (async () => {
    const res = await fetch("/tresult/sumbyjob");
    // const res = await fetch("/tmaster/tsellist/" + $userid);
    const tlist = await res.json();
    joblist = tlist.map( r => ({jobid:r.jobid, name: r.tdesc ,cnt:r.cnt, tcnt:r.tcnt} )) ;
    let job = undefined;
    if (curjobid>0) job = joblist.find( r => r.jobid === curjobid ) ;
    if (!job)  job = joblist[0];
    parms.jobid = job.jobid ;
    tcntsum = job.tcnt ;
  })();

  function enterkey(e) {
    if (e.key === 'Enter') {
        getData();
      }
  }

  const sortBy = { col: "", ascending: 1 };

  function sortdata(e) {
      if (sortBy.col == e.target.id) {
        sortBy.direction = sortBy.direction * -1;
      } else {
        sortBy.col = e.target.id;
        sortBy.direction = 1;
        if (sortBy.old) sortBy.old.textContent = sortBy.old.textContent.replace(/ [△▽]/,'') ;
      }
      e.target.textContent = e.target.textContent.replace(/ [△▽]/,'') ;
      e.target.textContent += sortBy.direction == 1 ? ' △': ' ▽' ;
      sortBy.old = e.target ;
      let usort = (a, b) =>
        a[e.target.id] < b[e.target.id] 
          ? -1 * sortBy.direction
          : a[e.target.id] > b[e.target.id]
          ? 1 * sortBy.direction
          : 0;
      intflist = intflist.sort(usort);
    };

  let qstr = $state('');
  let tcntsum = $state(0);
  async function getData() {
    document.body.style.cursor = "wait";
    dtls = [];
    intflist = [];
    setMsg("조회중입니다...");
    const st = Date.now();
    const res = await fetch("/tresult/intfList" ,
      { method : 'POST',
      headers: {
        "Content-Type": "application/json",
      },
      body : JSON.stringify(parms)
     }
    );
    if (res.ok) {
      intflist = await res.json();
      const elaps = getElapseTime(st) ;
      setMsg(`${intflist.length.toLocaleString()} 건 조회됨 (${elaps})`) ;

      // tcntsum = intflist.reduce((s,c) => s + c.tcnt, 0);
    } else {
      alert(res.statusText) ;
      setMsg('res.statusText');
    }

    document.body.style.cursor = "auto";

      // throw new Error(res.statusText);
  }
  async function getDetail(c) {
    // const res = await fetch("/bytcode?tcode=" + c);
    document.body.style.cursor = "wait";
    dtls = [];
    typelist = {};
    const res = await fetch("/tresult/packetList" ,
      { method : 'POST',
      headers: {
        "Content-Type": "application/json",
      },
      body : JSON.stringify(c)
     }
    );
    document.body.style.cursor = "auto";
    if (res.ok) {
      dtlsall = await res.json();
      typelist["** 합 계 **"] = dtlsall.length ;
      dtlsall.forEach((r,i) => { 
        const t = r.sflag == '2' ? '응답실패' : (r.diffc ? '불일치' : '일치' ) + ' - '
                + (r.diffc2 ? '불일치' : '일치' ) + ' - '
                + (r.col1 == 'N' ? '정상' : '오류' ) + ' - '
                + (r.o_col1 == 'N' ? '정상' : '오류' ) ;
        if(t in typelist)  typelist[t] += 1 ; else typelist[t] = 1;
        dtlsall[i].filterv = t;
      });
      dtls = dtlsall.slice() ;
    } else
      alert(res.message);
      // throw new Error(res.statusText);
  }

      function handleExcelDownload() {
        const ws = utils.json_to_sheet(
            intflist.map((row) => ({
                인터페이스ID: row.intf_id,
                인터페이스명: row.intf_nm,
                기능코드: row.func_cd,
                패킷건수: row.tcnt,
                응답코드일치건수: row.qcnt,
                데이터일치건수: row.qdcnt,
                응답건수: row.scnt,
                실패건수: row.tcnt-row.scnt,
                TOBE정상건수: row.ncnt,
                TOBE오류건수: row.scnt-row.ncnt,
                ASIS정상건수: row.o_ncnt,
                ASIS오류건수: row.tcnt-row.o_ncnt,
            })),
        );

        const wb = utils.book_new();
        utils.book_append_sheet(wb, ws, "인터페이스별수행현황");

        writeFile(wb, `${parms.jobid}_인터페이스별수행현황.xlsx`);
    }
let selectKey =$state(0);

</script>

<main class="flex flex-col h-full">
  <div class="headpan flex-none">
    {#if curjobid}
    <span class="text-xl font-bold w-[20rem]">[ {aqtConfig.menunm}({curjobid}) ]</span>
    {:else}
    <span>테스트작업ID:
      <select class="w-[18rem]" disabled={curjobid>0} onchange={(s) => {
        intflist=[];
        const findjob = joblist.find(j => j.jobid == s.target.value);
        // console.log("findjob:",findjob) ;
        if (findjob) tcntsum = findjob.tcnt ;
      }} id="jobid" bind:value={parms.jobid}>
        {#each joblist as t}
          <option value={t.jobid}>{t.jobid + " : " + t.name + " (IF:"+ t.cnt.toLocaleString('ko-KR')+"건)"}</option>
        {/each}
      </select>
    </span>
    {/if}
    <span>인터페이스ID: <input class="w-[18ch]" type="search" bind:value={parms.intf} /></span>
    <span>기능코드: <input class="w-[8ch]" type="text" bind:value={parms.func} /></span>
    <span title={colinfo} >기타조건 : <input class="w-[24rem]" type="search" bind:value={parms.conds} /></span>
    <button class="ml-auto" onclick={getData}>조회</button>
    <button disabled={intflist.length ==0} class="btn-excel "onclick={handleExcelDownload}>엑셀</button>
  </div>

  <div class="flex-[2_1_0] overflow-y-auto p-2 border-b-gray-300 border-b">
    
    <table id="tab1" class="w-full ">
    {#key parms.jobid }
      <thead>
        <tr>
          <th rowspan="2" class="cursor-pointer" id="intf_id" onclick={sortdata}>인터페이스ID ({intflist.length.toLocaleString("ko-KR")})</th>
          <th rowspan="2" class="cursor-pointer" id="intf_nm" onclick={sortdata}>인터페이스명</th>
          <th rowspan="2" class="cursor-pointer" id="func_cd" onclick={sortdata}>기능코드</th>
          <th rowspan="2" class="cursor-pointer" id="tcnt" onclick={sortdata} >패킷건수<br>({tcntsum.toLocaleString("ko-KR")})</th > 
          <th colspan="2" >일치건수</th > 
          <th colspan="4">TOBE(Linux)</th>
          <th colspan="2">ASIS(UNIX)</th>
        </tr>
        <tr>
          <th class="cursor-pointer" id="qcnt" onclick={sortdata} >응답코드</th>
          <th class="cursor-pointer" id="qdcnt" onclick={sortdata} >데이터</th>
          <th >응답</th>
          <th >응답실패</th>
          <th >정상</th>
          <th >오류</th>
          <th >정상</th>
          <th >오류</th>
        </tr>
      </thead>
    {/key}
      <tbody>
        {#each intflist as row (row.intf_id + row.func_cd )} 
          <tr tabindex="0" class:selected={ selectKey === row.intf_id+row.func_cd } onclick={(e)=>{
              if (selectKey === row.intf_id+row.func_cd) return;
              selectKey = row.intf_id + row.func_cd;
              cRow.intf_id = row.intf_id;cRow.func_cd = row.func_cd;cRow.jobid = row.jobid;
              getDetail(cRow);
              }}>
            <td class="text-left max-w-[30%]">{row.intf_id}</td>
            <td class="text-left">{row.intf_nm}</td>
            <td class="text-center">{row.func_cd}</td>
            <td onclick={()=>showModal=true}>{row.tcnt.toLocaleString("ko-KR")}</td>
            <td>{row.qcnt.toLocaleString("ko-KR")}</td>
            <td>{row.qdcnt.toLocaleString("ko-KR")}</td>
            <td>{row.scnt.toLocaleString("ko-KR")}</td>
            <td>{(row.tcnt-row.scnt).toLocaleString("ko-KR")}</td>
            <td>{row.ncnt.toLocaleString("ko-KR")}</td>
            <td>{(row.scnt-row.ncnt).toLocaleString("ko-KR")}</td>
            <td class="asis">{row.o_ncnt.toLocaleString("ko-KR")}</td>
            <td class="asis">{(row.tcnt-row.o_ncnt).toLocaleString("ko-KR")}</td>
          </tr>
        {/each}
        <!-- {:catch error}
          <p style="color: red">{error.message}</p>
        {/await} -->
      </tbody>
    </table>
  </div>
  <button disabled={dtls.length === 0} class="flex-none ml-auto mr-2 mt-1" onclick={()=>showModal=true}>유형별건수확인</button>
  <div class="flex-[1_1_0] overflow-y-auto p-2">
    <table class="w-[98%]">
      <thead>
        <tr>
          <th rowspan="2">ID</th>
          <th rowspan="2">기능코드</th>
          <th rowspan="2" class="cursor-pointer" id="org_glbl_id" >Org GUID ({dtls.length.toLocaleString("ko-KR")})</th>
          <th colspan="2">일치여부</th>
          <th colspan="5" class="font-semibold">TOBE(Linux)</th>
          <th colspan="5">ASIS(UNIX)</th>
          <th rowspan="2">시간차이</th>
        </tr>
        <tr>
          <th id="diffc" >응답코드</th>
          <th id="diffc2" >데이터</th>
          <th id="target" >대상</th>
          <th id="stat" >상태</th>
          <th id="stime" >송신시간</th>
          <th id="fcnt" >소요시간</th>
          <th id="rlen" >수신길이</th>
          <th id="o_target" >대상</th>
          <th id="o_stat" >상태</th>
          <th id="o_stime" >송신시간</th>
          <th id="o_fcnt" >소요시간</th>
          <th id="o_rlen" >수신길이</th>
        </tr>
      </thead>
      <tbody>
        {#each dtls as row,i }
          <tr tabindex="0"  
            ondblclick={(e) => {
                e.stopPropagation();
                parr2 = dtls.map((k) => ( { pkey:k.pkey, jobid:k.jobid }  ) ) ;
                vid2 = "block";
                pidx2 = i;
                pid2 = parr2[i];
              }}
 
          >
            <td class="font-semibold text-center">{row.pkey}</td>
            <td class="text-center">{row.func_cd}</td>
            <td class="text-left max-w-[30%]">{row.org_glbl_id}</td>
            <td class="text-center">{row.diffc ? '불일치' : '일치'}</td>
            <td class="text-center">{row.diffc2 ? '불일치' : '일치'}</td>
            <td class="text-center">{row.tlabel}</td>
            <td class="text-left">{row.sflag === '1' ? RSP_RST_DSCD[row.col1] : `응답실패 ${row.errinfo}`}</td>
            <td>{row.stime}</td>
            <td>{row.svctime.toLocaleString("ko-KR")}</td>
            <td>{row.rlen.toLocaleString("ko-KR")}</td>
            <td class="text-center">{row.o_tlabel}</td>
            <td class="asis text-center">{RSP_RST_DSCD[row.o_col1]}</td>
            <td class="asis">{row.o_stime}</td>
            <td class="asis">{row.o_svctime.toLocaleString("ko-KR")}</td>
            <td class="asis">{row.o_rlen.toLocaleString("ko-KR")}</td>
            <td>{(row.svctime - row.o_svctime).toLocaleString("ko-KR")}</td>
          </tr>
        {/each}
        <!-- {:catch error}
          <p style="color: red">{error.message}</p>
        {/await} -->
      </tbody>
    </table>
  </div>
</main>
<DetailTR2 bind:vid2 {pid2} {parr2} bind:pidx2 />

<Modal bind:show={showModal} wd="300px" hd="220px" clsv="top-[40%]">
  <div class="flex flex-col from-amber-100 via-sky-300 to-sky-500 bg-gradient-to-br ">
    <h2  class="mx-auto mt-6 text-center text-xl text-blue-800 font-bold" >
      유형별 건수
    </h2>
    <hr />
    <table class='text-[11px] text-gray-900'>
      <thead>
        <tr class="bg-amber-200 font-bold ">
          <th >응답일치 - 데이터일치 - TOBE응답 - ASIS응답</th>
          <th >건수</th>
        </tr>
      </thead>
      <tbody>
        {#each Object.entries(typelist).sort((a,b)=> b[1] - a[1]) as [k,v] }
          <tr class="bg-gray-100 font-semibold " >
            <td tabindex="0" class="text-left cursor-pointer" onclick={v => {
            if (v.currentTarget.innerText === "** 합 계 **") 
              dtls = dtlsall.slice() ;
            else
              dtls = dtlsall.filter( r => r.filterv == v.currentTarget.innerText);
          }}>{k}</td>
            <td>{v}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Modal>

<style>

  tbody td {
    text-align: right;
  }
  .text-left {
    text-align: left;
  }
  .text-center {
    text-align: center;
  }
  .selected {
     @apply  bg-gray-100 font-bold outline-2 outline outline-rose-800 outline-offset-[-1px] ;
  }

  .asis {
    @apply bg-gray-100 ;
  }
</style>
