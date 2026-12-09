<script>
  import DetailTR from "../lib/DetailTR.svelte";
  import DetailTR2 from "../lib/DetailTR2.svelte";
  import { authApps,RSP_RST_DSCD } from "../aqtstore.js";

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
  let vid2 = $state("none");
  let pid2 = $state(0);
  let parr2 = $state([]);
  let pidx2 = $state(0);
  let {
    onAction = $bindable(),
    conds = $bindable({
      tcode: "",
      rcode: "",
      page: 0,
      psize: 20,
      cond: "",
      uri: "",
      task: "",
      apps: "",
      sortby: "",
    }),
  } = $props();
  //  let rdata = Promise.resolve([]);
  let rdata = $state([]);
  let rhist = $state([]);
  let sortby = "";

  let pg = $derived(conds.page + 1);

  let selectedRowIds = [];

  let loading = false;
  async function getTRlist() {
    if (loading) return;
    if (conds.tcode == undefined) return [];
    conds.apps = $authApps;
    conds.sortby = sortby;
    loading = true;

    // pg = conds.page + 1;
    rdata = [];
    rhist = [];
    try {
      document.body.style.cursor = "wait";
      const res = await fetch("/tloaddata", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(conds),
      });
      if (res.ok) {
        rdata = await res.json();
      } else {
        throw new Error(res.statusText);
      }
    } catch (err) {
      alert("데이터 조회 중 오류가 발생했습니다: " + err.message);
    } finally {
      loading = false;
      document.body.style.cursor = "auto";
    }
  }

async function getTRHist(id) {

    // pg = conds.page + 1;
    rhist = [];
    // await tick() ;
    try {
      document.body.style.cursor = "wait";
      const res = await fetch("/tloaddata/testHistory/"+id);
      if (res.ok) {
        rhist = await res.json();
      }
    } catch (err) {
      alert("데이터 조회 중 오류가 발생했습니다: " + err.message);
    } finally {
      document.body.style.cursor = "auto";
    }
  }

  onAction = getTRlist;
</script>

<div class="flex flex-col h-full">
  <div class="headpan my-1 mr-1">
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
      Page크기
      <input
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
        type="search"
        bind:value={sortby}
      />
    </span>
  </div>
  <div class="flex-[4_1_0] h-full w-full overflow-auto [scrollbar-gutter:stable]">
    <table class="w-[130%] table-fixed">
      <thead>
        <tr>
          {#if conds.tcode == "%"}<th class="w-[10ch]">TID</th>{/if}
          <th class="w-[12ch]">ID</th>
          <th class="w-[20ch]">송신시간</th>
          <th class="w-16">elapsed</th>
          <th class="w-16">Method</th>
          <th class="w-[18ch]">URI</th>
          <th class="w-[12ch]">거래코드</th>
          <th class="w-[33ch]">GID</th>
          <th class="w-[15ch]">인터페이스</th>
          {#if col1 > ""} <th class="w-[10ch]">{col1}</th>{/if}
          <th class="w-14">크기</th>
          <th>응답데이터</th>
        </tr>
      </thead>
      <tbody>
        {#await rdata}
          <template>...조회중</template>
        {:then rows}
          {#each rows as row, i (row.pkey)}
            <tr
              tabindex="0"
              class={row.tcnt > 0 ? "tested" : ""} 
              onclick={() => {
                getTRHist(row.pkey);
              }}
              ondblclick={() => {
                pid = row.pkey;
                parr = rows.map((e) => e.pkey);
                pidx = i;
                vid = "block";
              }}
            >
              {#if conds.tcode == "%"}<td>{row.tcode}</td>{/if}
              <td><em>{row.pkey}</em></td>
              <td class="break-all" title={row.stime + " - " + row.rtime}
                >{row.stime.slice(0, -5)}</td
              >
              <td class="text-right">{row.elapsed.toLocaleString()}</td>
              <td>{row.method === null ? "" : row.method}</td>
              <td>{row.uri}</td>
              <td>{row.tran_cd}</td>
              <td title={row.org_glbl_id}>{row.glbl_id}</td>
              <td>{row.intf_id}</td>
              {#if col1 > ''}<td>{RSP_RST_DSCD[row.col1]}</td>{/if}
              <td class="text-right">{row.rlen.toLocaleString("ko-KR")}</td>
              <td class="text-left">{row.수신데이터 === null ? "" : row.rdata}</td>
            </tr>
          {/each}
        {/await}
      </tbody>
    </table>
  </div>
  {#if rhist.length > 0}
  <div class="text-left">* {rhist.length} 회 테스트 수행됨</div>
  <div class="flex-[1_1_0] h-full w-full overflow-auto [scrollbar-gutter:stable]">
    <table class="w-[130%] table-fixed">
      <thead>
        <tr>
          {#if conds.tcode == "%"}<th class="w-[8ch]">TID</th>{/if}
          <th class="w-[6ch]">JobID</th>
          <th class="w-[12ch]">대상</th>
          <th class="w-[24ch]">송신시간</th>
          <th class="w-[8ch]">소요시간</th>
          <th class="w-[5ch]">Status</th>
          <th class="w-[10ch]">응답코드</th>
          <th class="w-[8ch]">크기</th>
          <th class="text-left">응답데이터</th>
        </tr>
      </thead>
      <tbody>
        {#each rhist as rw , i }
          <tr tabindex="0"  
            ondblclick={(e) => {
                e.stopPropagation();
                parr2 = rhist.map((k) => ( { pkey:k.pkey, jobid:k.jobid }  ) ) ;
                vid2 = "block";
                pidx2 = i;
                pid2 = parr2[i];
              }}
           >
        {#if conds.tcode == "%"}<td>{rw.tcode}</td>{/if}
        <td>{rw.jobid}</td>
        <td>{rw.tlabel}</td>
        <td>{rw.stime}</td>
        <td>{rw.svctime}</td>
        <td>{rw.rcode}</td>
        <td>{RSP_RST_DSCD[rw.col1]}</td>
        <td>{rw.rdata.length.toLocaleString('ko-KR')}</td>
        <td>{rw.rdata}</td>
        </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {/if}
</div>
{#if vid === 'block'}
<DetailTR bind:vid {pid} {parr} bind:pidx origin="org" />
{/if}
{#if vid2 === 'block'}
<DetailTR2 bind:vid2 {pid2} {parr2} bind:pidx2 />
{/if}
<style>
  .tested {
    @apply font-bold text-blue-900 ;
  }
</style>