<!-- @migration-task Error while migrating Svelte code: `<tr>` is invalid inside `<table>` -->
<script lang="ts">
  import { isLogged, LOGLEVEL, userid,getLayoutParse } from "../aqtstore.js";
  import ParamInput from "./ParamInput.svelte";
  import DataCompare from "./DataCompare.svelte";
  let {
    vid = $bindable("none"),
    pidx = $bindable(0),
    parr = [],
    pid = 0,
    origin = "",
  } = $props();
  let modal;
  let cdata = $state([{pkey:0, sdata:"",rdata:"",rtime:"",slen:0,rlen:0}]);
  let odata = $state({ ok: false, display: true , row:{pkey:0, sdata:"",rdata:"",rtime:"",slen:0,rlen:0} });
  let comp_items = $state([]);
  let comp_title = $state({tobe:"TOBE", asis:"ASIS LOG"}) ;
  let showComp=$state(false) ;

  $effect(() => {
    
    if (modal) modal.style.display = vid;
    if (pid) getDetail(pid);
  });

  async function reSend(row) {
    fetch("/trequest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        insdata: [[row.pkey, row.cmpid, row.tcode, $userid]],
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }

  async function getDetail(pid) {
       const array = new Uint32Array(1);
    // console.log("isLogged:", $isLogged);
       const nnn = window.crypto.getRandomValues(array)[0] % 1000 ;
    let urlv = "/trlist/" + pid + `?v=${nnn}`;
    if (origin){
       urlv = "/tloaddata/" + pid + `?v=${nnn}`;
       odata.display = false;
    }

    const res = await fetch(urlv);
    cdata = await res.json();
    odata.ok = false;
    if (!origin) {
      await getOrig(cdata[0]);
      comp_items = await getLayoutParse(cdata[0].rdata, odata.row.rdata) ;
    } else
      comp_items = await getLayoutParse( '', cdata[0].rdata) ;

  }

  async function getNext() {
    if (pidx >= parr.length - 1) {
      window.alert("다음자료가 없습니다.");
      return;
    }
    pid = parr[++pidx];
    // await getDetail(parr[++pidx]);
    /* 
    const res = await fetch("/trlist/" + parr[++pidx]);
    if (res.ok) cdata = await res.json();
    else {
      const err = await res.json();
      window.alert(err.message);
    }
    odata.ok = false;
    if (document.getElementById("odata").style.display == "block")
    getOrig(cdata[0]);
    */
  }

  async function getPrev() {
    if (pidx < 1) {
      window.alert("이전자료가 없습니다.");
      return;
    }
    // await getDetail(parr[--pidx]);
    pid = parr[--pidx];

    /*     const res = await fetch("/trlist/" + parr[--pidx]);
    if (res.ok) cdata = await res.json();
    else {
      const err = await res.json();
      window.alert(err.message);
    }
    odata.ok = false;
    if (document.getElementById("odata").style.display == "block")
    getOrig(cdata[0]);
    */
  }

  function closedtl() {
    vid = "none";
    // modal = null ;
  }

  async function viewOrig(row) {
    if (odata.display  ) {
      odata.display = false;
    } else {
      await getOrig(row);
      odata.display = odata.ok ;
    }

  }

  async function getOrig(qdata) {
    let gdata;
    odata.ok = false ;

      const res = await fetch("/trlist/orig", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: qdata.cmpid,
          tcode: qdata.tcode,
          userid: $userid,
        }),
      });

      if (res.ok) {
        gdata = await res.json();
        odata.ok = true;
        odata.row = gdata[0];
      } else {
        const err = await res.json();
        window.alert(err.message);
        return;
      }

  }

  window.onclick = function (event) {
    // modal = document.getElementById("myModal");
    if (event.target == modal) {
      vid = "none";
    }
  };

  function trChange(row) {
    fetch("/trlist/change", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pkey: row.pkey,
        sdata: row.sdata,
        gubun: "sdata",
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }
  function handleReload() {
    window.location.reload(); // Reloads page from server
    getDetail(pid);
  }
  function trRedo(row) {
    fetch("/trlist/redo", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pkey: row.pkey,
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        await getDetail(pid);
        alert(rmsg.message);
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }

  let title = $state("파라미터");
  let params = $state([]);
  let showParam = $state(false);

  function applyqstr() {
    let pdata = "";
    let gubun: string = "params";
    if (title === "파라미터") {
      const pp = new URLSearchParams(params);
      cdata[0].params = pp.toString();
      pdata = pp.toString();
    } else {
      gubun = "headers";
      pdata = params.map(([k, v]) => `${k}:${v}`).join("\r\n");
      cdata[0].headers = pdata;
    }

    fetch("/trlist/change", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pkey: pid,
        params: pdata,
        gubun: gubun,
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }
  function openHeaders() {
    if (cdata[0]) {
      title = "헤더";
      if (cdata[0].headers !== null)
        params =
          cdata[0].headers
            .split("\n")
            .filter((l) => l.includes(":"))
            .map((l) =>
              l
                .trim()
                .match(/(.*?):(.*)/)
                .slice(1, 3),
            ) || [];
      else params = [];
      showParam = true;
    } else {
      alert("선택된 행의 헤더 정보가 없습니다.");
    }
  }
  function openParams() {
    if (cdata[0]) {
      title = "파라미터";
      const pp = new URLSearchParams(cdata[0].params) || [];
      params = Array.from(pp.entries());
      showParam = true;
    } else {
      alert("선택된 행의 파라미터 정보가 없습니다.");
    }
  }
</script>

<ParamInput
  bind:showModal={showParam}
  bind:items={params}
  {title}
  pkey={pid}
  onApply={applyqstr}
/>
<DataCompare  bind:showComp items={comp_items} title={comp_title} />
<!-- The Modal -->
<div id="myModal" bind:this={modal}>
  <!-- Modal content -->
  <div class="modal-content">
    <!-- {#if cdata.length > 0} -->
      <div class="ny1 text-left">
        <span class="text-[1.2rem] font-thin text-gray-800"
          >전문ID : {cdata[0].pkey}
          {#if !origin}
            &nbsp; 원본: ({cdata[0].cmpid})
          {/if} &nbsp; 테스트ID: {cdata[0].tcode}
        </span>
        {#if !origin}
          <span class="ml-12 px-4 py-2 text-[1.2rem]  text-white bg-blue-900 rounded-lg border-yellow-500 border-2">
            {cdata[0].sflag === '1' ? "응답" : cdata[0].sflag === '2' ?"응답실패":"미수행" }</span>
          {#if odata.ok && cdata[0].sflag > '0'}
          <span class="px-4 py-2 text-[1.2rem]  text-white bg-blue-900 rounded-lg border-yellow-500 border-2">
            응답코드 {cdata[0].col1 === odata.row.col1 ? "일치" : "불일치" }
          </span>
          {/if}
        {/if}
        <nav>
          {#if !origin}
            <button disabled={$isLogged < LOGLEVEL.USER2 } onclick={async () => reSend(cdata[0])}>재전송</button>
          {/if}
          <button onclick={async () => getDetail(cdata[0].pkey)}
            >새로고침</button
          >
          <button disabled={pidx >= parr.length - 1} onclick={async () => getNext()}>다음</button>
          <button disabled={pidx < 1} onclick={async () => getPrev()}>이전</button>
          {#if !origin}
            <button
              onclick={async () => {
                viewOrig(cdata[0]);
              }}
              >{#if odata.display  }원본감추기{:else}원본보기{/if}</button
            >
          {/if}
          <button class="btn-close" onclick={closedtl}>Close</button>
        </nav>
      </div>

      <table class="m-0 p-0">
        <tbody>
          <tr class="h-6">
            <td class="lbl">URI(SvcID)</td>
            <td >{`${cdata[0].method || ""} ${cdata[0].uri} ${cdata[0].pro == '3' ? '('+ cdata[0].tpsvc + ')' : '' }`}</td >
            <td class="lbl">원GID</td><td>{cdata[0].org_glbl_id} </td>
            <td class="lbl">인터페이스</td><td>{cdata[0].intf_id} </td>
            <td class="lbl">거래코드</td><td>{cdata[0].tran_cd} </td>
            <td class="lbl">생성일자</td><td>{cdata[0].cdate} </td>
          </tr>
          <tr class="h-6">
            <td class="lbl">오류정보</td><td colspan="3" class="font-bold text-rose-900">{cdata[0].errinfo}</td>
            <td class="lbl">송수신코드</td>
            <td
              >{cdata[0].pro !== "1"
                ? cdata[0].sdata.substring(197, 200)
                : ""} : {cdata[0].rsp_sys_cd}</td
            >
            <td class="lbl">Source</td>
            <td>{cdata[0].srcip + ":" + cdata[0].srcport} </td>
            <td class="lbl">Destination</td>
            <td>{cdata[0].dstip + ":" + cdata[0].dstport}</td>
          </tr>
        </tbody>
      </table>
      {#if cdata[0].method > ""}
        <div class="ny3 text-[0.9rem]">
          <span class="stitle ">요청헤더</span> <br />
          <textarea spellcheck="false" readonly rows="4"
            >{cdata[0].headers}</textarea
          >
        </div>
      {/if}
      <div class="ny3 text-[0.9rem]">
        <dev class="my-1 flex gap-2 h-[30px] items-center">
          <span class="stitle"
            >{"요청데이터 : " + cdata[0].slen.toLocaleString("ko-KR")}
          </span>
          {#if $isLogged > LOGLEVEL.USER1}
            <button onclick={() => trChange(cdata[0])}>송신저장</button>
            <button onclick={() => trRedo(cdata[0])}>송신원복</button>
              {#if cdata[0].method > ""}
              <button onclick={openParams}>파라미터</button>
              <button onclick={openHeaders}>헤더</button>
            {/if}
          {/if}
          {#if comp_items.length > 0 }<button onclick={() =>  showComp = true }>상세항목비교</button>{/if}
        </dev>
        <textarea
          spellcheck="false"
          rows="5"
          cols="120"
          bind:value={cdata[0].sdata}
        ></textarea>
      </div>

      <div class="data">
        <div class="cdata">
          <div class="srtime">
            <span class="label col-span-4 font-[1.5rem] text-purple-900">{origin ? "원 LOG정보" : "TOBE"}</span>
            <span class="label">송수신</span>
            <span> {`${cdata[0].stime} ~ ${cdata[0].rtime.substring(5)} (${cdata[0].svctime} 초)`} </span>
            <span class="label">GID</span>
            <span>{cdata[0].glbl_id}</span >
          </div>
          {#if cdata[0].method > ""}
            <div class="ny3">
              <span class="stitle">응답헤더</span> <br />
              <textarea readonly rows="4">{cdata[0].rhead}</textarea>
            </div>
          {/if}
          <div class="ny3">
            <span class="stitle" >{`응답길이 : ${cdata[0].rlen.toLocaleString("ko-KR")} 응답결과구분(${cdata[0].col1})`}</span>
            <br />
            <div class="rdata ">
              {#if cdata[0].rcode === 999}
              <span class="errcs">{cdata[0].errinfo}</span>
              {:else if /^\d{8}/.test(cdata[0].rdata)}
                <span class="bg-orange-300">{cdata[0].rdata.slice(0, 400) ?? ""}</span><span class="bg-emerald-200">{cdata[0].rdata.slice(400, 700) ?? ""}</span>
              {:else}
                {cdata[0].rdata.slice(0, 700) ?? ""}
              {/if}<span
                class={cdata[0].rdata.slice(700, 703) === "ERM"
                  ? "errcs"
                  : ""}
                >{cdata[0].rlen > 700 && cdata[0].rcode !== 999
                  ? cdata[0].rdata.slice(700)
                  : ""}</span
              >
            </div>
          </div>
        </div>
        {#if odata.display }
        <div id="odata" >
          {#if odata.ok}
            <div class="srtime">
            <span class="label col-span-4 font-[1.5rem] text-blue-800">원 LOG정보</span>
            <span class="label">송수신(원본)</span>
            <span> {`${odata.row.stime} ~ ${odata.row.rtime.substring(5)} (${odata.row.svctime} 초)`}</span>
            <span class="label">GID</span>
            <span>{odata.row.glbl_id}</span >
            </div>

            {#if cdata[0].method > ""}
              <div class="ny3">
                <span class="stitle">응답헤더</span> <br />
                <textarea readonly rows="4">{odata.row.rhead}</textarea>
              </div>
            {/if}
            <div class="ny3">
              <span class="stitle" >{`응답길이 : ${odata.row.rlen.toLocaleString("ko-KR")}  응답결과구분(${odata.row.col1})`}</span>
              <br />
              <div class="rdata">
                {#if /^\d{8}/.test(odata.row.rdata)}
                  <span class="bg-orange-300">{odata.row.rdata.slice(0, 400) ?? ""}</span><span class="bg-emerald-200">{odata.row.rdata.slice(400, 700) ?? ""}</span>
                {:else}
                  {odata.row.rdata.slice(0, 700) ?? ""}
                {/if}<span
                  class={odata.row.rdata.slice(700, 703) === "ERM"
                    ? "errcs"
                    : ""}
                  >{odata.row.rlen > 700
                    ? odata.row.rdata.slice(700)
                    : ""}</span
                >
              </div>
            </div>
          {/if}
        </div>
        {/if}
      </div>
    <!-- {/if} -->
  </div>
</div>

<style>
  /* The Modal (background) */
  #myModal {
    display: none; /* Hidden by default */
    position: fixed; /* Stay in place */
    z-index: 10; /* Sit on top */
    left: 0;
    right: 0;
    top: 0;
    font-family: Tahoma, Geneva, Verdana, sans-serif, "Segoe UI";
    width: 100%; /* Full width */
    height: 98vh;
    overflow: auto; /* Enable scroll if needed */
    background-color: rgb(0, 0, 0); /* Fallback color */
    background-color: rgba(0, 0, 0, 0.4); /* Black w/ opacity */
  }

  /* Modal Content/Box */
  .modal-content {
    background-color: #e1e6f6;
    margin: 2px auto; /* 15% from the top and centered */
    padding: 15px;
    border: 1px solid #888;
    width: 98%;
  }

  .data {
    display: flex;
    font-size: 0.8rem;
    text-align: left;
  }
  #odata {
    /* display: block; */
    border-left: 3px double #888;
  }
  .cdata,
  #odata {
    flex: 1 1 0;
  }
  /* .modal-content > div  {
    width : 95%;
    padding-left : 1em ;
  } */
  .modal-content table {
    border-collapse: collapse;
    width: 100%;
    height: auto;
    overflow: hidden;
  }
  .modal-content td {
    margin: 0;
    padding: 0.5rem;
    vertical-align: middle;
    text-align: left;
    /* font-size: 0.9rem; */
    max-width: 20%;
    background-color: #ffffff;
    border: 1px solid #8d95b6;
  }
  td.lbl {
    background-color: var(--th_bgcolor);
    color: var(--th_color);
    text-align: center;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .ny1 {
    box-shadow: 0px 0px 3px gray;
    margin: 0.5em 0;
    padding: 0.5em 0.5em;
    vertical-align: middle;
  }

  .ny1 nav {
    float: right;
  }
  .stitle {
    @apply ml-2 text-[1rem] text-blue-950 whitespace-pre;
  }
  .srtime {
    @apply grid grid-cols-[6rem_auto_4rem_auto] bg-gray-400 gap-[1px] p-[1px] m-0 text-blue-950;
  }
  .srtime > span {
    @apply border bg-white m-0 p-2 text-center ;
  }
  .srtime > span.label {
    @apply bg-slate-100 font-semibold
  }
  .rdata {
    @apply bg-slate-50 h-auto overflow-y-auto resize-y break-all whitespace-pre-wrap 
      min-h-16 border border-gray-500 p-1 font-mono;
  }
  .rdata span {
    @apply m-0 p-0
  }
  .errcs {
    @apply text-rose-800;
  }
  textarea {
    @apply w-full border-gray-500 rounded resize-y break-all whitespace-pre-wrap;
  }
</style>
