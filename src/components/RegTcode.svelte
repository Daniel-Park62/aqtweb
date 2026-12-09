<script>
  import { onMount } from "svelte";
  import {
    getLvlnm,
    getLvls,
    getPros,
    getProNm,
    getAppid,
  } from "../lib/Common.svelte";
  import Modal from "../lib/Modal2.svelte";
  import CopyTr from "../lib/CopyTr.svelte";
  import { isLogged,LOGLEVEL } from "../aqtstore.js";
  let rdata = $state(Promise.resolve([]));
  let tcode = $state('');
  let jobnm = $state("등록");
  let curRow = $state({});
  let encv = $state(true);

  let showModal = $state(false);
  let showModal2 = $state(false);
  let showing = $state(false);
  let rmsg = $state("");
  let progressV = $state(5);
  function updTcode() {
    if (jobnm === "등록") {
      if (!/[0-9]$/.test(curRow.tcode)) {
        alert("테스트코드 끝자리는 숫자를 입력하세요.");
        return;
      }
    }
    fetch("/tmaster", {
      method: jobnm === "등록" ? "POST" : "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tcode: curRow.tcode.toUpperCase(),
        lvl: curRow.lvl,
        appid: curRow.appid,
        desc1: curRow.desc1,
        tdate: curRow.tdate,
        endDate: curRow.endDate,
        thost: curRow.thost ?? "",
        tport: curRow.tport ?? 0,
        thost_asis: curRow.thost_asis ?? "",
        tport_asis: curRow.tport_asis ?? 0,
        encval: encv ? "euc-kr" : "",
        tdir: curRow.tdir ?? "",
        pro: curRow.pro ?? "0",
        tuser: curRow.tuser ?? "",
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
        if (res.status < 300) {
          showModal = false;
          getdata();
        }
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }

  function eraseTr() {
    let codes = rdata.filter((r) => r.chk).map((r) => r.tcode);

    if (codes.length == 0) return;
    if (!confirm(codes + " 전문삭제 진행할까요? ")) return;
    fetch("/tmaster/erasetr", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        codes: codes,
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        if (res.status < 400) {
          alert("정상 삭제되었습니다 \n" + Object.entries(rmsg));
          getdata();
        }
      })
      .catch((err) => {
        throw err;
      });
  }

  function delTcode() {
    const delcodes = rdata.filter((r) => r.chk).map((r) => r.tcode);

    if (delcodes.length == 0) return;
    if (!confirm(delcodes + " 삭제하시겠습니까?")) return;
    // console.log("del code:", delcodes) ;
    fetch("/tmaster", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        codes: delcodes,
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        if (res.status < 400) {
          alert("정상 삭제되었습니다");
          getdata();
        }
      })
      .catch((err) => {
        throw err;
      });
  }

  async function copyTrs() {
    const codes = rdata.filter((r) => r.chk).map((r) => r.tcode);
    if (codes.length == 0) {
      alert("생성할 테스트코드를 선택하세요.");
      return;
    }
    if (!confirm(codes + " 전문생성 진행할까요? ")) return;
    rmsg = "";
    showing=true ;
    let ic=0;
    document.body.style.cursor = 'wait';
    for (const row of rdata) {
      if (! row.chk) continue ;
      const res = await fetch("/tmaster/copyTr", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          srccode: row.tcode,
          dstcode: row.tcode,
          cond: "",
          cnt: 0,
        }),
      });
      row.chk = false ;
      const rsp = await res.json();
      if (res.ok) {
        rmsg += row.tcode + ": " + rsp[0].icnt + " 건 등록\n";
      } else {
        rmsg += row.tcode + ": (error)" + rsp.message + "\n";
      }
      ic++ ;
      progressV=(ic*100/codes.length);

    }
    // showing=false;
    document.body.style.cursor = 'auto';
  }

  async function getdata() {
    const res = await fetch(`/tmaster?tid=${tcode}`);
    if (res.status <= 300) {
      rdata = await res.json();
    } else {
      throw new Error(res.statusText);
    }
  }

  onMount(getdata);
</script>
<Modal bind:showModal={showing} showcls={false} wd="280px" hd="260px" >
<div class="flex-col mx-auto my-5 text-center text-blue-800 ">
  <h2 class="text-center" >전문생성 진행률({progressV}%)</h2>
  <progress class="w-full text-black"  value={progressV} max="100"></progress>
  <br>
  <p class="border-2 border-gray-300 rounded h-[160px] overflow-auto whitespace-pre-wrap font-thin">{rmsg}</p>
  <div class="p-2 flex justify-center">
    <button type="button" onclick={() => (showing = false)}>확인</button>
  </div>
</div>
</Modal>
<main class="h-full w-full box-border">
  <div class="headpan">
    <button disabled={$isLogged < LOGLEVEL.ADMIN }
      onclick={() => {
        (jobnm = "등록"),
          curRow = {...curRow},
          (curRow.tcode = ""),
          (curRow.type = "1"),
          (curRow.lvl = "1"),
          (curRow.endDate = null),
          (curRow.tdate = new Date().toISOString().slice(0, 10));
        showModal = true;
      }}>신규등록</button
    >
    <button disabled={$isLogged < LOGLEVEL.ADMIN} class="btn-delete" onclick={delTcode}>선택삭제</button>
    <button disabled={$isLogged < LOGLEVEL.ADMIN}
      onclick={() => {
        showModal2 = true;
      }}>전문생성</button
    >
    <button disabled={$isLogged < LOGLEVEL.ADMIN} onclick={copyTrs}>전문일괄생성</button>
    <button disabled={$isLogged < LOGLEVEL.ADMIN} class="btn-delete" onclick={eraseTr}>전문삭제</button>
    <span class="ml-3"> *검색코드 : <input onkeydown={(e) => {
      if (e.key === 'Enter') getdata() ;
    }} class="w-[16rem] font-semibold p-1" placeholder="정규식사용가능" type="search" bind:value={tcode} /></span>
    <button class="ml-auto" onclick={getdata}>조회</button>
  </div>

  <div
    class="flex-[1_1_0] h-[calc(100%-50px)] w-full overflow-y-auto overflow-x-hidden [scrollbar-gutter:stable]"
  >
    <table>
      <thead>
        <tr>
          <th class="w-10">&nbsp;</th>
          <th class="w-[20ch]">테스트Id</th>
          <th>테스트명</th>
          <th class="w-[10ch]">APPID</th>
          <th class="w-[10ch]">단계 </th>
          <th class="w-[14ch]">테스트시작일</th>
          <th class="w-[14ch]">종료일</th>
          <th>대상서버(Tobe:Asis)</th>
          <th class="w-[10ch]">대상Port</th>
          <th class="w-[10ch]">전문구분</th>
          <th class="w-[12ch]">encode</th>
          <th class="w-[16ch]">데이터건수</th>
        </tr>
      </thead>
      <tbody>
        {#await rdata}
          <tr><td>...waiting</td></tr>
        {:then rows}
          {#each rows as row (row.tcode)}
            <tr
              tabindex="0" 
              title={row.querystr}
              onclick={(e) => (curRow = row)}
              ondblclick={() => {
                if ($isLogged < LOGLEVEL.ADMIN) return ;
                curRow = row;
                encv = curRow.encval === "euc-kr";
                jobnm = "수정";
                showModal = true;
              }}
            >
              <td><input type="checkbox" bind:checked={row.chk} /></td>
              <td class="tcode"><strong>{row.tcode}</strong></td>
              <td class="text-left">{row.desc1}</td>
              <td class="appid">{row.appid}</td>
              <td class="lvl">{getLvlnm(row.lvl)}</td>
              <td class="tdate">{row.tdate}</td>
              <td class="endDate">{row.endDate === null ? "" : row.endDate}</td>
              <td class="test-left">{row.thost}{row.thost_asis ? ` : ${row.thost_asis}`:''}</td>
              <td class="tport">{row.tport}{row.tport_asis ? ` : ${row.tport_asis}` :'' }</td>
              <td class="pro">{getProNm(row.pro)}</td>
              <td class="encval">{row.encval}</td>
              <td class="cnt" style="text-align:right"
                >{row.data_cnt.toLocaleString("ko-KR")}</td
              >
            </tr>
          {/each}
        {:catch err}
          <tr><td class="text-red-700">{err.message}</td></tr>
        {/await}
      </tbody>
    </table>
  </div>
</main>
<Modal bind:showModal showcls={false} wd="530px" hd="480px">
  <div class="hero from-amber-100 via-sky-300 to-sky-500 bg-gradient-to-br">
    <h2
      class="mx-auto my-5 text-center sm:text-4xl text-3xl text-blue-800 font-bold"
    >
      {curRow.tcode} 테스트코드 {jobnm}
    </h2>
    <hr />
    <div class="items p-5">
      <div class="item in_label">테스트코드:</div>
      <div class="text-left">
        <input
          disabled={jobnm !== "등록"}
          class="item in_value"
          pattern="[A-Z0-9-]{3}[0-9]{1}"
          title="끝자리는 숫자입력"
          bind:value={curRow.tcode}
        />
      </div>
      <div class="item in_label">테스트명:</div>
      <div class="text-left">
        <input class="item in_value" type="search" bind:value={curRow.desc1} />
      </div>
      <div class="item in_label">APPID:</div>
      <div class="text-left">
        <select class="item in_value" bind:value={curRow.appid}>
          {#each getAppid() as r}
            <option value={r.appid}>
              {r.appname}
            </option>
          {/each}
        </select>
      </div>
      <div class="item in_label">단계:</div>
      <div class="text-left">
        <select class="item in_value" bind:value={curRow.lvl}>
          {#each Object.entries(getLvls()) as [key, value], index (key)}
            <option value={key}>{value}</option>
          {/each}
        </select>
      </div>
      <div class="item in_label">테스트시작일:</div>
      <div class="text-left">
        <input class="item in_value" type="date" bind:value={curRow.tdate} />
      </div>
      <div class="item in_label">대상서버:</div>
      <div class="text-left">
        <input title="Tobe" class="item in_value" bind:value={curRow.thost} />
        <input title="Asis" class="item in_value" bind:value={curRow.thost_asis} />
      </div>
      <div class="item in_label">대상Port:</div>
      <div class="text-left">
        <input title="Tobe" class="item in_value" type="number" min="2" max="65535" bind:value={curRow.tport}  />
        <input title="Asis" class="item in_value" type="number" min="2" max="65535" bind:value={curRow.tport_asis}  />
      </div>
      <div class="item in_label">전문구분:</div>
      <div class="text-left">
        <select class="item in_value" bind:value={curRow.pro}>
          {#each Object.entries(getPros()) as [key, value], index (key)}
            <option value={key}>{value}</option>
          {/each}
        </select>
      </div>
      <span class="item in_label">
        <input type="checkbox" bind:checked={encv} />
        EUC-KR
      </span>
    </div>
    <hr />
    <div class="p-2 gap-2 flex justify-center">
      <button type="button" onclick={updTcode}>저장</button>
      <button type="button" onclick={() => (showModal = false)}>닫기</button>
    </div>
  </div>
</Modal>
<CopyTr bind:showCopyTr={showModal2} selcode={curRow.tcode} tlist={rdata} ocond={curRow.querystr} />

<style>
  .items {
    display: grid;
    grid-template-columns: 8rem auto;
    gap: 10px 20px;
    /* align-content: start;
    justify-content: stretch; */
  }

  .item {
    vertical-align: text-bottom;
  }
  /*   h2 {
    font-size: 18px;
    font-weight: bold;
    color: darkblue;
  } */
  .in_value {
    border: 1px solid silver;
    border-radius: 5px;
    font-size: 14px;
    /* width: 100%; */
  }
  .in_label {
    text-align: end;
  }
</style>
