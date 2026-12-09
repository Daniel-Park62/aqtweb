<script>
  import { getLayoutParse } from "../aqtstore";
  let { showComp = $bindable(false), items = [], title = {} } = $props();

  let dialog;

  $effect(() => {
    console.log('showComp:', showComp);
    if (dialog && showComp) {
      dialog.showModal();
      // items = Object.entries( qs.parse(resultStr == "" ? "key=value" : resultStr,{ duplicates: 'combine' })) ;
    }
  });
</script>

<dialog 
  bind:this={dialog}
  onclose={() => (showComp = false)}
  oncancel={() => {
    showComp = false;
  }}
>
  <dev class="flex flex-col p-4 gap-2 items-center ">
    <div class="flex-none border-l-4 border-indigo-700 pl-3 tracking-wider text-xl font-bold text-indigo-950 self-start" >
      상세항목비교
    </div>
    <div class="w-full p-2 h-[600px] overflow-auto">
      <table class="h-full">
        <thead class="bg-slate-100 text-gray-700 font-semibold sticky top-0 z-10">
          <tr>
            <th>항목명</th>
            <th>{title.tobe ?? 'TOBE'}</th>
            <th>{title.asis ?? 'ASIS'}</th>
          </tr>
        </thead>
        <tbody>
          {#each items as item }
            <tr class={item[0] == '거래헤더부' ? "bg-slate-500 text-yellow-600" : item[1] !== item[2] ? "bg-orange-200 font-bold" : "text-blue-900"}>
              <td >{item[0]}</td>
              <td >{item[1]}</td>
              <td >{item[2]}</td>
            </tr>
          {/each}
        </tbody>
      </table>
      {#if items.length === 0}
        <p class="empty-msg">표시할 내역이 없습니다.</p>
      {/if}
    </div>
    <dev class="flex-none mt-auto w-full flex gap-6 justify-center">
      <button class="btn-close" onclick={() => dialog.close()}>닫기</button>
    </dev>
  </dev>
</dialog>

<style>
  dialog {
    @apply rounded-lg border border-gray-300 h-fit;
  }

  dialog::backdrop {
    background: rgba(0, 0, 0, 0.3);
  }

  .row {
    display: flex;
    gap: 8px;
    margin-bottom: 10px;
  }
  input {
    padding: 2px 8px;
    border: 1px solid #ccc;
    border-radius: 4px;
  }
</style>
