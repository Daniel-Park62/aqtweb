<script>

  import TidList from "./TidList.svelte";
  import Trtable from "./Trtable.svelte";
  import Modal from "../lib/Modal2.svelte";

  let onAction ;
  let qing=$state("");
  let sio_id = $state("");
  let tcode = $state("");

  let dtls = $state([]);
  let showModal = $state(false);
  let tcodelist = $state([]) ;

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

  (async () => {
    const res = await fetch("/testSinalio/message/list");
    const tlist = await res.json();
    tcodelist = tlist.map( r => ({tcode:r.SIO_ID, name:r.SIO_NM } )) ;
    tcodelist.unshift({tcode:'',name:'ALL'}) ;

  })();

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
      dtls = dtls.sort(usort);
    };
  
  async function getDetail(c) {
    // const res = await fetch("/bytcode?tcode=" + c);
    document.body.style.cursor = "wait";
    qing="조회중...";
    const res = await fetch("/byservice" ,
      { method : 'POST',
      headers: {
        "Content-Type": "application/json",
      },
      body : JSON.stringify({tcode: c})
     }
    );
    qing="";
    document.body.style.cursor = "auto";
    if (res.ok)
      dtls = await res.json();
    else
      throw new Error(res.statusText);
  }
  $effect(() => {
    getDetail(tcode);
  });

</script>

<style>
  tbody td {
    text-align: right;
  }
  .text-left {
    text-align: left;
  }
</style>

<main class="flex flex-col h-full">
  <div class="headpan">
    <div class="text-right">시나리오ID:</div>
    <select id="tcode" class="in_value" bind:value={sio_id}>
      {#each tcodelist as t}
        <option value={t.tcode}>{t.tcode + " : " + t.name}</option>
      {/each}
    </select>
  </div>

  <div class="h-[30vh] w-full overflow-y-auto border-0 flex-none p-2">
    <TidList sio_id={sio_id} bind:tcode  vdisp={false} />
  </div>
  <div
    class="text-justify bg-slate-200 text-blue-950 text-2xl mt-2 mx-2 pl-2 rounded"
  >
    서비스별 현황({tcode}) {qing}
  </div>
  <div class="flex-[1_1_0] overflow-y-auto p-2">
    <table class="w-[98%]">
      <thead>
        <tr>
          <th rowspan="2" class="cursor-pointer" id="svcid" onclick={sortdata}
            >서비스ID ({dtls.length.toLocaleString("ko-KR")})</th
          >
          <th rowspan="2" class="cursor-pointer" id="svckor" onclick={sortdata}
            >서비스명</th
          >
          <th rowspan="2" class="cursor-pointer" id="cumcnt" onclick={sortdata}
            >누적건수</th
          >
          <th rowspan="2" class="cursor-pointer" id="tcnt" onclick={sortdata}
            >패킷건수</th
          >
          <th colspan="4">TOBE</th>
          <th colspan="2">ASIS</th>
          <th colspan="2">차이비교</th>
        </tr>
        <tr>
          <th id="scnt" onclick={sortdata}>성공건수</th>
          <th id="fcnt" onclick={sortdata}>실패건수</th>
          <th id="avgt" onclick={sortdata}>평균시간</th>
          <th id="stdv" onclick={sortdata}>표준편차</th>
          <th id="o_avgt" onclick={sortdata}>평균시간</th>
          <th id="o_stdv" onclick={sortdata}>표준편차</th>
          <th>평균차이</th>
          <th>편차차이</th>
        </tr>
      </thead>
      <tbody>
        <!-- {#await promise}
          <p>...waiting</p>
        {:then rows} -->
        {#each dtls as row}
          <tr
            tabindex="0"
            ondblclick={() => {
              conds = { ...conds, tcode, page: 0, intf: row.svcid };
              showModal = true;
              onAction() ;
            }}
          >
            <td class="text-left max-w-[30%]">{row.svcid}</td>
            <td class="text-left ">{row.svckor}</td>
            <td>{row.cumcnt.toLocaleString("ko-KR")}</td>
            <td>{row.tcnt.toLocaleString("ko-KR")}</td>
            <td>{row.scnt.toLocaleString("ko-KR")}</td>
            <td>{row.fcnt.toLocaleString("ko-KR")}</td>
            <td>{row.avgt}</td>
            <td>{row.stdv}</td>
            <td class="bg-gray-100">{row.o_avgt}</td>
            <td class="bg-gray-100">{row.o_stdv}</td>
            <td class={row.avgt > row.o_avgt ? "text-red-800" : "text-blue-800"}
              >{(row.avgt - row.o_avgt).toLocaleString("ko-KR")}</td
            >
            <td>{(row.stdv - row.o_stdv).toLocaleString("ko-KR")}</td>
          </tr>
        {/each}
        <!-- {:catch error}
          <p style="color: red">{error.message}</p>
        {/await} -->
      </tbody>
    </table>
  </div>
  <div class="fff">
    <!--   <Modal3 bind:isOpen={showModal} 
  title={'testmodal3'} 
  contentComponent={Trtable} 
  contentProps={conds} />
 -->
    <Modal bind:showModal>
      <Trtable bind:conds bind:onAction />
    </Modal>
  </div>
</main>
