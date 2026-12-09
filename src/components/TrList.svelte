<svelte:window on:keydown={enterkey} />
<script>
  import { onMount } from "svelte";
  import { userid } from "../aqtstore.js";
  import Trtable from "./Trtable.svelte";
  import { getColInfo,trimObjectValues,getElapseTime } from "../lib/Common.svelte";

  let {setMsg} = $props();
  let onAction ;
  let conds = $state({
    tcode: "",
    rcode: '',
    page: 0,
    psize: 20,
    cond: "",
    uri: "",
    apps:"",
    ogid: "",
    gid: "",
    intf: "",
    trancd: "", //거래코드
  });

  let tcodelist = $state([]);
  let selected = $state() ;
  
  let tcntx =  $state('');
  async function getTRlistm() {
    conds.tcode = selected.tcode ;
    document.body.style.cursor = "wait";
    tcntx = '조회중' ;
    trimObjectValues(conds) ;
    const res = await fetch("/trlist/tcnt", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(conds),
    });
    document.body.style.cursor = "auto";
    if (res.ok) {
      const rdata = await res.json();
      const tcnt = rdata[0].tcnt ;
      tcntx = Number(tcnt).toLocaleString() +' 건';
      setMsg(`${tcntx} 조회됨`);
      let lpg = Math.trunc(tcnt / conds.psize) ;
      if (tcnt > 0 && (tcnt % conds.psize) === 0) lpg-- ;
      if (conds.page > lpg)    conds.page = lpg ;
      conds = { ...conds };
      onAction() ;
      // conds.page = Math.min( Math.trunc(Number(tcnt) / conds.psize), conds.page ) ;
    } else {
      // rdata = Promise.resolve([]);
      const err = await res.json() ;
      alert(err.message);
      tcntx = '      ';
      // throw new Error(res.statusText);
    }
  }

  onMount(async () => {
    const res = await fetch( "/tmaster/tsellist/"+$userid ) ;
    tcodelist = await res.json(); 
    tcodelist.unshift({tcode:'%',name:'ALL'});
    selected = tcodelist[0];
//    conds.tcode = selected.code ;
    // promise = Promise.resolve(tcodelist) ;
  });
  
  function enterkey(e) {
    if (e.keyCode == 13) {
        getTRlistm();
      }
  }
</script>

<main class="flex flex-col h-full" role="none" >
  <div class="flex-none headpan mb-0 " role="none"  >
    <p>* 테스트ID : </p> 
    <select class="w-[10rem]" bind:value={selected} >
        
      {#each tcodelist as tc}
      <option value={tc}>
        {tc.tcode + ' : ' + tc.name}
      </option>
      {/each}
    </select>
    <span>URI : <input type="text" bind:value={conds.uri} /></span>
    <span>응답코드 : <input class='w-14' type="number" bind:value={conds.rcode} /></span>
    <span>거래코드: <input class="w-[12ch]" type="search" bind:value={conds.trancd} /></span>
    <span>원GID : <input class="w-[16rem]" type="search" bind:value={conds.ogid} /></span>
    <span>인터페이스: <input class="w-[14ch]" type="search" bind:value={conds.intf} /></span>
    <span title={getColInfo('# t.칼럼명 접두어 사용 #')} >기타 : <input class="w-[20rem]" type="search" bind:value={conds.cond} /></span>
    <button  class="ml-auto" onclick={getTRlistm}>조회</button>
    <span class='w-20'>{tcntx}</span>

  </div>
  <div class="h-full border-0">
    <Trtable bind:conds bind:onAction />
  </div>
</main>
