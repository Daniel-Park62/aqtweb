<!-- @migration-task Error while migrating Svelte code: `<tr>` is invalid inside `<table>` -->
<script lang="ts">
  import { isLogged, LOGLEVEL, userid,getLayoutParse } from "../aqtstore.js";
  import DataCompare from "./DataCompare.svelte";
  import ParamInput from "./ParamInput.svelte";

  let {
    vid2 = $bindable("none"),
    pidx2 = $bindable(0),
    parr2 = [],
    pid2 = {},
  } = $props();
  let modal;
  let cdata = $state({});
  let comp_items = $state([]);
  let comp_title = $state({tobe:"TOBE", asis:"ASIS"}) ;
  let showComp=$state(false) ;
  $effect(() => {
    if (modal) modal.style.display = vid2;
    if (pid2.pkey) getDetail(pid2) ;
  });

  async function reSend(row) {
    fetch("/trequest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        insdata: [[row.pkey, row.cmpid, row.tcode, $userid, row.jobid]],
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

  async function getDetail(row) {
    const res = await fetch("/tresult/findById", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(row) 
    }) ;
    if (res.ok) {
      cdata = await res.json();
      comp_items = await getLayoutParse(cdata.rdata, cdata.o_rdata) ;
      comp_title.asis = cdata.o_tlabel;
      comp_title.tobe = cdata.tlabel;
    } else {
      closedtl();
      alert(res.message);
    }

  }

  async function getNext() {
    if (pidx2 >= parr2.length - 1) {
      window.alert("다음자료가 없습니다.");
      return;
    }
    pid2 = parr2[++pidx2];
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
    getOrig(cdata);
    */
  }

  async function getPrev() {
    if (pidx2 < 1) {
      window.alert("이전자료가 없습니다.");
      return;
    }
    // await getDetail(parr[--pidx]);
    pid2 = parr2[--pidx2];


  }

  function closedtl() {
    vid2 = "none";
    // modal = null ;
  }


  window.onclick = function (event) {
    // modal = document.getElementById("myModal");
    if (event.target == modal) {
      vid2 = "none";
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
        await getDetail(pid2);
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
      cdata.params = pp.toString();
      pdata = pp.toString();
    } else {
      gubun = "headers";
      pdata = params.map(([k, v]) => `${k}:${v}`).join("\r\n");
      cdata.headers = pdata;
    }

    fetch("/trlist/change", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pkey: pid2,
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
    if (cdata) {
      title = "헤더";
      if (cdata.headers !== null)
        params =
          cdata.headers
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
    if (cdata) {
      title = "파라미터";
      const pp = new URLSearchParams(cdata.params) || [];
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
  pkey={pid2}
  onApply={applyqstr}
/>
<DataCompare  bind:showComp items={comp_items} title={comp_title} />
<!-- The Modal -->
<div id="myModal" bind:this={modal} >
  <div class="modal-content" >
    {#if Object.keys(cdata).length !== 0 } 
      <div class="ny1 text-left">
        <span class="text-[1.2rem] text-gray-800">
           전문ID : {cdata.pkey} &nbsp; 원본: ({cdata.cmpid}) <!-- &nbsp; 테스트ID: {cdata.tcode} -->
        </span>
        <span class="ml-12 px-4 py-2 text-[1.2rem] text-white bg-blue-900 rounded-lg border-yellow-500 border-2">
          {cdata.sflag === '1' ? "응답" : cdata.sflag === '2' ?"응답실패":"미수행" }</span>
        <span class="px-4 py-2 text-[1.2rem] text-white bg-blue-900 rounded-lg border-yellow-500 border-2">
          응답코드 {cdata.diffc === 0 ? "일치" : "불일치" }
        </span>
        <span class="px-4 py-2 text-[1.2rem] text-white bg-blue-900 rounded-lg border-yellow-500 border-2">
          데이터 {cdata.diffc2 === 0 ? "일치" : "불일치" }
        </span>
        <nav>
          <button disabled={$isLogged < LOGLEVEL.USER2 } onclick={async () => reSend(cdata)}>재전송</button>
          <button onclick={async () => getDetail(cdata.pkey)} >새로고침</button >
          <button disabled={pidx2 >= parr2.length - 1}  onclick={async () => getNext()}>다음</button>
          <button disabled={pidx2 < 1} onclick={async () => getPrev()}>이전</button>
          <button class="btn-close" onclick={closedtl}>Close</button>
        </nav>
      </div>

      <table class="m-0 p-0">
        <tbody>
          <tr class="h-6">
            <td class="lbl">URI(SvcID)</td>
            <td >{`${cdata.method || ""} ${cdata.uri} ${cdata.pro == '3' ? '('+ cdata.tpsvc + ')' : '' }`}</td >
            <td class="lbl">원GID</td><td>{cdata.org_glbl_id} </td>
            <td class="lbl">인터페이스(기능)</td><td>{cdata.intf_id} ({cdata.func_cd})</td>
            <td class="lbl">거래코드</td><td>{cdata.tran_cd} </td>
            <td class="lbl">생성일자</td><td>{cdata.cdate} </td>
          </tr>
          <tr class="h-6">
            <td class="lbl">오류정보</td><td colspan="3" class="font-bold text-rose-900">{cdata.errinfo}</td>
            <td class="lbl">송수신코드</td>
            <td
              >{cdata.pro !== "1"
                ? cdata.sdata.substring(197, 200)
                : ""} : {cdata.rsp_sys_cd}</td
            >
            <td class="lbl">Source</td>
            <td>{cdata.srcip + ":" + cdata.srcport} </td>
            <td class="lbl">Destination</td>
            <td>{cdata.dstip + ":" + cdata.dstport}</td>
          </tr>
        </tbody>
      </table>
          {#if cdata.method > ""}
            <div class="ny3 text-[0.9rem] flex-[1_1_0]">
              <span class="stitle w-full">요청헤더</span> <br />
              <textarea spellcheck="false" readonly rows="4"
                >{cdata.headers}</textarea
              >
            </div>
          {/if}
          <div class="ny3 text-[0.9rem]">
            <dev class="mt-1 flex gap-2 items-center">
              <span class="stitle"
                >{"요청길이 : " + cdata.slen.toLocaleString("ko-KR")}
              </span>
              {#if $isLogged > LOGLEVEL.USER1}
                <button onclick={() => trChange(cdata)}>송신저장</button>
                <button onclick={() => trRedo(cdata)}>송신원복</button>
                 {#if cdata.method > ""}
                  <button onclick={openParams}>파라미터</button>
                  <button onclick={openHeaders}>헤더</button>
                {/if}
              {/if}
              <button onclick={() =>  showComp = true }>상세항목비교</button>
            </dev>
            <textarea 
              spellcheck="false"
              rows="5"
              cols="120"
              bind:value={cdata.sdata}
            ></textarea>
          </div>
      <div class="data">
        <div class="cdata">
          <div class="srtime">
            <span class="label col-span-4 font-[1.5rem] text-purple-900">TOBE - ({cdata.tlabel})</span>
            <span class="label">송수신</span>
            <span> {`${cdata.stime} ~ ${cdata.rtime.substring(5)} (${cdata.svctime} 초)`} </span>
            <span class="label">GID</span>
            <span>{cdata.glbl_id}</span >
          </div>
          {#if cdata.method > ""}
            <div class="ny3">
              <span class="stitle">응답헤더</span> <br />
              <textarea readonly rows="4">{cdata.rhead}</textarea>
            </div>
          {/if}
          <div class="ny3">
            <span class="stitle" >{`응답길이 : ${cdata.rlen.toLocaleString("ko-KR")}  응답결과구분(${cdata.col1})`}</span>
            <br />
            <div class="rdata ">
              {#if cdata.rcode === 999}
              <span class="errcs">{cdata.errinfo}</span>
              {:else if /^\d{8}/.test(cdata.rdata)}
                <span class="bg-orange-300">{cdata.rdata.slice(0, 400) ?? ""}</span><span class="bg-emerald-200">{cdata.rdata.slice(400, 700) ?? ""}</span>
              {:else}
                {cdata?.rdata.slice(0, 700) ?? ""}
              {/if}<span
                class:errcs={cdata?.rdata.slice(700, 703) === "ERM"}
                >{cdata.rlen > 700 && cdata.rcode !== 999 ? cdata.rdata.slice(700) : ""}</span>
            </div>
          </div>
        </div>
        <div id="odata">
            <div class="srtime">
            <span class="label col-span-4 font-[1.5rem] text-blue-900">ASIS - ({cdata.o_tlabel})</span>
            <span class="label">송수신(원본)</span>
            <span> {`${cdata.o_stime} ~ ${cdata.o_rtime.substring(5)} (${cdata.o_svctime} 초)`}</span>
            <span class="label">GID</span>
            <span>{cdata.o_glbl_id}</span >
            </div>

            {#if cdata.method > ""}
              <div class="ny3">
                <span class="stitle">응답헤더</span> <br />
                <textarea readonly rows="4">{cdata.o_rhead}</textarea>
              </div>
            {/if}
            <div class="ny3">
              <span class="stitle" >{`응답길이 : ${cdata.o_rlen.toLocaleString("ko-KR")}  응답결과구분(${cdata.o_col1})`}</span>
              <br />
              <div class="rdata" >
                {#if /^\d{8}/.test(cdata.o_rdata)}
                  <span class="bg-orange-300">{cdata.o_rdata.slice(0, 400) ?? ""}</span><span class="bg-emerald-200">{cdata.o_rdata.slice(400, 700) ?? ""}</span>
                {:else}
                  {cdata?.o_rdata.slice(0, 700) ?? ""}
                {/if}<span
                  class:errcs={cdata.o_rdata.slice(700, 703) === "ERM"}
                  >{cdata.o_rlen > 700 ? cdata.o_rdata.slice(700) : ""}</span
                >
              </div>
            </div>
        </div>
      </div>
  {/if}
  </div>
</div>

<style>
  /* The Modal (background) */
  #myModal {
    display: none; /* Hidden by default */
    position: fixed; /* Stay in place */
    z-index: 50; /* Sit on top */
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
    @apply grid grid-cols-[6rem_auto_4rem_auto] bg-gray-600 gap-[1px] p-[1px] m-0 text-blue-950;
  }
  .srtime > span {
    @apply  m-0 p-2 text-center bg-white ;
  }
  .srtime > span.label {
    @apply  bg-slate-100 font-semibold  ;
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
