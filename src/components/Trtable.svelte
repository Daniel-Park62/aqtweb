
<script lang="ts">
  import { authApps, userid, isLogged, LOGLEVEL, RSP_RST_DSCD } from "../aqtstore.js";
  import DetailTR from "../lib/DetailTR.svelte";
  import { onMount, tick } from "svelte";

  let col1 = $state(""),
      col2 = $state("");

  fetch("/trlist/config")
    .then((res) => res.json())
    .then((r) => {
      if (r?.col1) col1 = r.col1;
      if (r?.col2) col2 = r.col2;
      //  console.log(r, col1, col2);
    })
    .catch((err) => console.error(err));

  let vid = $state("none");
  let pid = $state(0);
  let parr = $state([]);
  let pidx = $state(0);

  /** @type {{conds?: any}} */
  let { onAction = $bindable(),
    conds = $bindable({
      tcode: "",
      rcode: "",
      page: 0,
      psize: 20,
      cond: "",
      uri: "",
      task: "",
      apps: "",
    }),
  } = $props();

  let sortby = "";
  let rdata = $state([]);
  let pg = $derived(conds.page + 1);

  async function reSend() {
    const datas = rdata
      .filter((r) => r.chk)
      .map((r) => {
        return [r.pkey, r.id, r.tid, $userid];
      });
    if (datas.length === 0) {
      alert("선택된 자료가 없습니다.");
      return;
    }
    // console.log(datas) ;
    fetch("/trequest", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ insdata: datas }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }
  
  let loading = false;

  async function getTRlist() {
    if (loading) return;
    if (conds.tcode == undefined) return [];

    loading = true;

    // pg = conds.page + 1;
    conds.apps = $authApps;
    conds.sortby = sortby ?? "";
    document.body.style.cursor = "wait";
    rdata = [];
    await tick();
    try {
      const res = await fetch("/trlist", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(conds),
      });
      if (res.ok) {
        rdata = await res.json();
        // console.log("trlist end", rdata) ;
      } else {
        const etext = await res.text() || res.statusText ;
        throw new Error(etext);
      }
    } catch (err) {
      alert("조회오류: " + err.message);
    } finally {
      document.body.style.cursor = "auto";
      loading = false;
    }
  }

  async function getDownLoad() {
    conds.apps = $authApps;
    const res = await fetch("/tresult", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(conds),
    });
    if (res.ok) {
      //      rdata = await res.json();
      const file = await res.blob();
      const downloadUrl = window.URL.createObjectURL(file); // 해당 file을 가리키는 url 생성

      const anchorElement = document.createElement("a");
      document.body.appendChild(anchorElement);
      anchorElement.download = conds.tcode; // a tag에 download 속성을 줘서 클릭할 때 다운로드가 일어날 수 있도록 하기
      anchorElement.href = downloadUrl; // href에 url 달아주기

      anchorElement.click(); // 코드 상으로 클릭을 해줘서 다운로드를 트리거

      document.body.removeChild(anchorElement); // cleanup - 쓰임을 다한 a 태그 삭제
      window.URL.revokeObjectURL(downloadUrl); // cleanup - 쓰임을 다한 url 객체 삭제
    } else {
      const err = await res.json();
      // throw new Error(res.statusText);
      alert("다운로드 중 오류가 발생했습니다\n" + err.message);
    }
  }

  function hdkeypress(event) {
		if (event.key === 'Enter') getTRlist() ;
	}

  onAction = getTRlist;
</script>

<div class="flex flex-col h-full w-full border-0">
  <div class="flex-none headpan my-1">
    <span>
      Page <input
        type="number"
        min="1"
        class="w-16 text-center"
        bind:value={pg}
        onchange={() => {
          conds.page = pg - 1;
          getTRlist();
        }}
      />
      Page크기 <input
        type="number"
        min="1"
        class="w-16 text-center"
        bind:value={conds.psize}
      />
    </span>

    <button
      onclick={() => {
        conds.page++;
        getTRlist();
      }}
    >
      Next &gt;</button
    >
    {#if pg > 1}
      <button
        onclick={() => {
          conds.page--;
          getTRlist();
        }}
      >
        &lt; Prev
      </button>
    {/if}
    <span>
      정렬 : <input
        placeholder="o_stime"
        class="w-[20rem]"
        type="text"
        bind:value={sortby}
      />
    </span>
    <div class="ml-auto">
      <button disabled={$isLogged < LOGLEVEL.USER2 } onclick={reSend}>재전송</button>
      <button class="btn-excel" onclick={getDownLoad}>CSV</button>
    </div>
  </div>
  <div
    class="flex-[1_1_0] h-full w-full overflow-auto [scrollbar-gutter:stable] p-2"
  >
    <table class="w-[130%] table-fixed">
      <thead>
        <tr>
          <th class="w-10"
            ><input
              type="checkbox"
              onchange={(e) => {
                for (let i = 0; i < rdata.length; ++i) {
                  rdata[i].chk = e.target.checked;
                }
              }}
            /></th
          >
          {#if conds.tcode == '%'}<th class="w-[10ch]">TID</th>{/if}
          <th class="w-[12ch]">ID</th>
          <th class="w-[19ch]">송신시간</th>
          <th class="w-[4rem]">elapsed</th>
          <th class="w-[4rem]">Method</th>
          <th class="w-[20ch]">URI</th>
          <th class="w-[3rem]">Status</th>
          <th class="w-[12ch]">거래코드</th>
          <th class="w-14">APID</th>
          <th class="w-[34ch]">GID</th>
          <th class="w-[15ch]">인터페이스</th>
          {#if col1 > ""} <th class="w-[10ch]">{col1}</th>{/if}
          <th class="w-[4rem]">응답크기</th>
          <th>응답데이터</th>
        </tr>
      </thead>
      <tbody>
        {#await rdata}
          <tr><td>Waiting... </td></tr>
        {:then rows}
          {#each rows as row, i (row.pkey)}
            <tr
              tabindex="0"
              class={row.sflag}
              onclick={(e) => {
                pidx = i;
                // pid = row.pkey;
              }}
              ondblclick={(e) => {
                vid = "block";
                pidx = i;
                parr = rows.map((k) => k.pkey);
                pid = row.pkey;
              }}
            >
              <td class="text-center"
                ><input
                  class="chkb"
                  type="checkbox"
                  bind:checked={row.chk}
                /></td
              >
              {#if conds.tcode == '%'}<td>{row.tid}</td>{/if}
              <td><strong><em>{row.pkey}</em></strong></td>
              <td title={row.송신시간+' - '+ row.rtime}>{row.송신시간.slice(0, -5)}</td>
              <td class="text-right">{row.소요시간}</td>
              <td >{row.method === null ? "" : row.method}</td>
              <td class="text-left">{row.uri}</td>
              <td >{row.status}</td>
              <td>{row.tran_cd}</td>
              <td>{row.appid}</td>
              <td title={row.org_glbl_id}>{row.glbl_id}</td>
              <td>{row.intf_id}</td>
              {#if col1 > ''}<td >{RSP_RST_DSCD[row.col1]}</td>{/if}
              <td class="text-right w-10">{row.수신크기.toLocaleString("ko-KR")}</td>
              <td class="text-left "
                >{row.수신데이터 === null ? "" : row.수신데이터}</td>
            </tr>
          {/each}
        {:catch err}
          <template style="color: red">{err.message}</template>
        {/await}
      </tbody>
    </table>
  </div>
</div>
{#if vid === 'block'}
<DetailTR bind:vid {pid} {parr} bind:pidx />
{/if}