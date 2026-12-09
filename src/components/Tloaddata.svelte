<script>
  import { onMount } from "svelte";
  import Tloadtable from "./Tloadtable.svelte";
  import { userid } from "../aqtstore.js";
  import { getColInfo, trimObjectValues } from "../lib/Common.svelte";

  let selected = $state({});
  let tlist = $state([]);
  let onAction ;
  let conds = $state({
    tcode: "",
    rcode: '',
    pkey: 0,
    page: 0,
    psize: 20,
    cond: "",
    uri: "",
    ogid: "",
    gid: "",
    intf: "",
    trancd: "", //거래코드
  });

  let tcntx = $state("");

  async function inquery() {
    conds.tcode = selected.tcode;
    tcntx = "조회중";
    trimObjectValues(conds);
    const res = await fetch("/tloaddata/tcnt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(conds),
    });
    if (res.ok) {
      const row = await res.json();
      const tcnt = row.tcnt;
      tcntx = Number(tcnt).toLocaleString() + " 건";
      let lpg = Math.trunc(tcnt / conds.psize);
      if (tcnt > 0 && (tcnt % conds.psize) === 0) lpg--;
      if (conds.page > lpg)       conds.page = lpg;
      conds = { ...conds };
      onAction();
      // conds.page = Math.min( Math.trunc(Number(tcnt) / conds.psize), conds.page ) ;
    } else {
      // rdata = Promise.resolve([]);
      tcntx = "      ";
      const err = await res.json();
      alert(err.message);
      // throw new Error(err.message);
    }
  }

  onMount(async () => {
    const res = await fetch("/tmaster/listByTload");
    tlist = await res.json();
    tlist.unshift({ tcode: "%", name: "ALL" });
    selected = tlist[0];
  });

  function enterkey(e) {
    if (e.keyCode == 13) {
      inquery();
    }
  }
</script>

<svelte:window on:keydown={enterkey} />

<main class="flex flex-col h-full" role="none">
  <div class="flex-none headpan mb-0" role="none">
    <p>* 테스트ID :</p>
    <select class="w-[10rem]" bind:value={selected}>
      {#each tlist as tc}
        <option value={tc}>
          {tc.tcode + " : " + tc.name}
        </option>
      {/each}
    </select>
    <span>URI : <input type="text" bind:value={conds.uri} /></span>
    <span
      >응답코드 : <input
        class="w-14"
        type="number"
        bind:value={conds.rcode}
      /></span
    >
    <span
      >거래코드: <input
        class="w-[12ch]"
        type="search"
        bind:value={conds.trancd}
      /></span
    >
    <span
      >원GID : <input
        class="w-[16rem]"
        type="search"
        bind:value={conds.ogid}
      /></span
    >
    <span
      >인터페이스: <input
        class="w-[14ch]"
        type="search"
        bind:value={conds.intf}
      /></span
    >
    <span title={getColInfo("# t.칼럼명 형식 접두어 사용 #")}
      >기타 : <input
        class="w-[20rem]"
        type="search"
        bind:value={conds.cond}
      /></span
    >
    <button class="ml-auto" onclick={inquery}>조회</button>
    <span class="w-20">{tcntx}</span>
  </div>
  <div class="h-full">
    <Tloadtable bind:conds bind:onAction />
  </div>
</main>
