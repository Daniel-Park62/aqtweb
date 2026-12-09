
<script>
    import { getColInfo } from "../lib/Common.svelte";
  let tlist_org = $state([]);
  
  let { showCopyTr = $bindable(false) , selcode, tlist, ocond='' } = $props();
  let dialog; 
  let conds = $state({
    srccode: '',
    dstcode: '',
    uri: "",
    cnt: 0,
    cond: ""
  });
  let rdata = Promise.resolve([]);
  let rmsg=$state("↓ 데이터생성 버튼을 누르면 작업이 시작됩니다.");

  async function createTr() {
    rmsg = ">>> 작업중..." + JSON.stringify(conds) ;
    document.body.style.cursor = "wait";
    const res = await fetch("/tmaster/copyTr", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(conds),
    });
    document.body.style.cursor = "auto";
    if (res.ok) {
      rdata = await res.json();
      rmsg = rdata[0].v_msg ;
          //  console.log("createTR end", rdata) ;
    } else {
      rdata = Promise.resolve([]);
      const err = await res.json() ;
      rmsg = err.message ;
      throw new Error(err);
    }

  }

  (async () => {

    const reso = await fetch( "tloaddata/getcodes" ) ;
    tlist_org = await reso.json(); 
    tlist_org.unshift({tcode:'%',sdate:'ALL'});

  })();
  
  $effect(() => {
    if (dialog && showCopyTr) { 
      conds.srccode = selcode ;
      conds.dstcode = selcode ;
      conds.cond = ocond ;
      dialog.showModal();
    }
  });

</script>
<dialog bind:this={dialog} 
    onclose={() => (showCopyTr = false)} oncancel={() => {showCopyTr = false}} >
  
<h2>테스트데이터 생성</h2>
<div class="items">
  <span class="in_label">원본:</span><span>
    <select  class="in_value" bind:value={conds.srccode} >
      {#each tlist_org as torg }
        <option value={torg.tcode}>{torg.tcode + ' : ' + torg.sdate}</option>
      {/each}
    </select>
  </span>
  <span class="in_label">대상:</span><span>
    <select  class="in_value" bind:value={conds.dstcode} >
      {#each tlist as t }
        <option value={t.tcode}>{t.tcode + ' : ' + t.name}</option>
      {/each}
    </select>
  </span>
  <!-- svelte-ignore a11y_label_has_associated_control -->
  <div class="item in_label">URI or 서비스:</div><input class="item in_value" bind:value={conds.uri}/>
  <div class="item in_label">인터페이스별 건수:</div><input class="item in_value" type="number" bind:value={conds.cnt}/>
  <div class="item in_label">기타조건:</div><textarea title={getColInfo('# t.칼럼명 접두어 사용 #')} rows="3" class="item in_value" style="grid-column: 2 / span 3;" bind:value={conds.cond}></textarea>
</div>
<p>** 작업정보 **</p>
<div class="flex-col">
  <span class="h-auto whitespace-normal max-w-[500px]">{rmsg}</span>
</div>
<hr>
<div class="flex justify-center gap-2 m-2 p-2 shadow">
  <button onclick={createTr}>데이터생성</button>
  <button onclick={() => dialog.close()}>닫기</button>
</div>
</dialog>
<style>
dialog {
 @apply rounded-lg border border-gray-300 ;
}
dialog::backdrop { background: rgba(0, 0, 0, 0.3); }

.items {
    display:grid;
    grid-template-columns: 8rem 1fr 12rem 1fr;
    gap: 10px 20px;
    align-content: start; 
    background-color:rgb(160, 185, 187);
    padding: 0.5em;
    min-height: auto;
  }

  .item {
    vertical-align: text-bottom ;
  }

  .in_value {
    border: 1px solid silver;
    border-radius: 2px;
    padding: 2px;
    width: 100%;
  }
  .in_label {
    text-align: end;
  }
</style>
