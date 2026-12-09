<script>
  import DetailTR2 from "../lib/DetailTR2.svelte";
  import { RSP_RST_DSCD } from "../aqtstore";
  import Modal from "../lib/Modal2.svelte";
  import { getColInfo, trimObjectValues,getElapseTime } from "../lib/Common.svelte";
  import Pagination from "../lib/Pagenation.svelte";

  let vid2 = $state("none");
  let pid2 = $state({});
  let parr2 = $state([]);
  let pidx2 = $state(0);
  let { setMsg } = $props() ;
  let parms = $state({
    jobid: 0,
    intf: "",
    func: "",
    conds: "",
    gid: "",
    page: 0,
    psize: 20,
    diff:0,
    diff2:0
  });
  let dtls = $state([]);
  let dtlsall = [];

  let showModal = $state(false);
  let intflist = $state([]);
  let typelist = $state({});
  let joblist = $state([]);
  (async () => {
    const res = await fetch("/tresult/sumbyjob");
    // const res = await fetch("/tmaster/tsellist/" + $userid);
    const tlist = await res.json();
    joblist = tlist.map((r) => ({
      jobid: r.jobid,
      name: r.tdesc,
      cnt: r.cnt,
      tcnt: r.tcnt,
    }));
    const job = joblist[0];
    parms.jobid = job.jobid;
    tcntsum = job.tcnt;
  })();

  function enterkey(e) {
    if (e.key === "Enter") {
      getData();
    }
  }
  function handleChange(event) {
    parms.page = event.page - 1;
    getData();
  }
  const sortBy = { col: "", ascending: 1 };
  function sortdata(e) {
    if (sortBy.col == e.target.id) {
      sortBy.direction = sortBy.direction * -1;
    } else {
      sortBy.col = e.target.id;
      sortBy.direction = 1;
      if (sortBy.old)
        sortBy.old.textContent = sortBy.old.textContent.replace(/ [△▽]/, "");
    }
    e.target.textContent = e.target.textContent.replace(/ [△▽]/, "");
    e.target.textContent += sortBy.direction == 1 ? " △" : " ▽";
    sortBy.old = e.target;
    let usort = (a, b) =>
      a[e.target.id] < b[e.target.id]
        ? -1 * sortBy.direction
        : a[e.target.id] > b[e.target.id]
          ? 1 * sortBy.direction
          : 0;
    intflist = intflist.sort(usort);
  }


  let tcntsum = $state(0);

  async function getData() {
    // const res = await fetch("/bytcode?tcode=" + c);
    document.body.style.cursor = "wait";
    trimObjectValues(parms);
    setMsg("조회중입니다...");
    const st = Date.now();
    dtls = [];
    typelist = {};
    const res = await fetch("/tresult/packetList2", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parms),
    });
    document.body.style.cursor = "auto";

    if (res.ok) {
      dtlsall = await res.json();
      tcntsum = dtlsall.cnt ;
      const elaps = getElapseTime(st) ;
      setMsg(`${tcntsum.toLocaleString()} 건 조회됨 (${elaps})`) ;
/*       typelist["** 합 계 **"] = dtlsall.length;
      dtlsall.forEach((r, i) => {
        const t =
          r.sflag == "2"
            ? "응답실패"
            : (r.diffc ? "불일치" : "일치") +
              " - " +
              (r.diffc2 ? "불일치" : "일치") +
              " - " +
              (r.col1 == "N" ? "정상" : "오류") +
              " - " +
              (r.o_col1 == "N" ? "정상" : "오류");
        if (t in typelist) typelist[t] += 1;
        else typelist[t] = 1;
        dtlsall[i].filterv = t;
      }); */
      dtls = dtlsall.rows ; // .slice();
    } else {
      setMsg(res.message);
      alert(res.message);
    // throw new Error(res.statusText);
    }
  }

  async function handleExcelDownload() {
    document.body.style.cursor = "wait";
    trimObjectValues(parms);
    const res = await fetch("/tresult/excelOut", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parms),
    });
    document.body.style.cursor = "auto";
    if (res.ok) {
      //      rdata = await res.json();
      const file = await res.blob();
      const downloadUrl = window.URL.createObjectURL(file); // 해당 file을 가리키는 url 생성

      const anchorElement = document.createElement("a");
      document.body.appendChild(anchorElement);
      anchorElement.download = `${parms.jobid}_원본비교`; // a tag에 download 속성을 줘서 클릭할 때 다운로드가 일어날 수 있도록 하기
      anchorElement.href = downloadUrl; // href에 url 달아주기

      anchorElement.click(); // 코드 상으로 클릭을 해줘서 다운로드를 트리거

      document.body.removeChild(anchorElement); // cleanup - 쓰임을 다한 a 태그 삭제
      window.URL.revokeObjectURL(downloadUrl); // cleanup - 쓰임을 다한 url 객체 삭제
    } else {
      // rdata = Promise.resolve([]);
      console.log(res.statusText);
      throw new Error(res.statusText);
    }
  }
  let selectKey = $state(0);
</script>

<svelte:window on:keydown={enterkey} />

<main class="flex flex-col h-full">
  <div class="headpan flex-none">
    <span
      >테스트작업ID:
      <select
        class="w-[22ch]"
        onchange={(s) => {
          intflist = [];
          const findjob = joblist.find((j) => j.jobid == s.target.value);
          // console.log("findjob:",findjob) ;
          if (findjob) tcntsum = findjob.tcnt;
        }}
        id="jobid"
        bind:value={parms.jobid}
      >
        {#each joblist as t}
          <option value={t.jobid}
            >{t.jobid +
              " : " +
              t.name +
              " (IF:" +
              t.cnt.toLocaleString("ko-KR") +
              "건)"}</option
          >
        {/each}
      </select>
    </span>
    <span
      >인터페이스ID: <input
        class="w-[14ch]"
        type="search"
        bind:value={parms.intf}
      /></span
    >
    <span
      >기능코드: <input
        class="w-[8ch]"
        type="text"
        bind:value={parms.func}
      /></span
    >
    <span
      >Org.GID : <input
        class="w-[28ch]"
        type="search"
        bind:value={parms.gid}
      /></span
    >
    <span class="inline-flex align-middle">&nbsp; 응답코드불일치 &nbsp; <input
      type="checkbox"
      class="size-[1.5em] "
      bind:checked={parms.diff}
    /> </span>
    <span class="inline-flex align-middle">&nbsp; 데이터불일치 &nbsp;<input
      type="checkbox"
      class="size-[1.5em]"
      bind:checked={parms.diff2}
    /> </span>
    <span title={getColInfo("# tobe a.칼럼 , asis b.칼럼 형식 #")}
      > &nbsp; 기타조건 : <input class="w-[32ch]" type="search" bind:value={parms.conds} /></span
    >
    <button class="ml-auto" onclick={getData}>조회</button>
    <button title="최대 10만건 다운됨" class="btn-excel" onclick={handleExcelDownload}>엑셀</button>
  </div>
  <Pagination
    totalItems={tcntsum}
    currentPage={parms.page + 1}
    bind:itemsPerPage={parms.psize}
    pageGroupSize={5}
    onChange={handleChange}
  />
  <div class="flex-[1_1_0] overflow-auto p-2">
    <table class="w-[120%]">
      <thead>
        <tr>
          <th rowspan="2">인터페이스</th>
          <th rowspan="2">기능</th>
          <th rowspan="2" class="cursor-pointer" id="org_glbl_id"
            >Org GUID ({dtls.length.toLocaleString("ko-KR")})</th
          >
          <th colspan="2">일치여부</th>
          <th colspan="6" class="font-semibold">TOBE(Linux)</th>
          <th colspan="6">ASIS(UNIX)</th>
          <th rowspan="2">시간차이</th>
        </tr>
        <tr>
          <th id="diffc">응답코드</th>
          <th id="diffc2">데이터</th>
          <th id="target">대상</th>
          <th id="stat">상태</th>
          <th id="stime">송신시간</th>
          <th id="fcnt">소요시간</th>
          <th id="rlen">수신길이</th>
          <th id="rdata">수신값</th>
          <th id="o_target">대상</th>
          <th id="o_stat">상태</th>
          <th id="o_stime">송신시간</th>
          <th id="o_fcnt">소요시간</th>
          <th id="o_rlen">수신길이</th>
          <th id="o_rdata">수신값</th>
        </tr>
      </thead>
      <tbody>
        {#each dtls as row, i}
          <tr
            class={"h-auto whitespace-normal d" + row.diffc2} 
            tabindex="0"
            ondblclick={(e) => {
              e.stopPropagation();
              parr2 = dtls.map((k) => ({ pkey: k.pkey, jobid: k.jobid }));
              vid2 = "block";
              pidx2 = i;
              pid2 = parr2[i];
            }}
          >
            <td class="text-center w-[14ch]">{row.intf_id}</td>
            <td class="text-center">{row.func_cd}</td>
            <td class="text-left w-[18ch]">{row.org_glbl_id}</td>
            <td class="text-center">{row.diffc ? "불일치" : "일치"}</td>
            <td class="text-center">{row.diffc2 ? "불일치" : "일치"}</td>
            <td class="text-center">{row.tlabel}</td>
            <td class="text-left max-w-[3rem]"
              >{row.sflag === "1"
                ? RSP_RST_DSCD[row.col1]
                : '응답실패' }</td
            >
            <td class="w-[12ch]">{row.stime}</td>
            <td>{row.svctime.toLocaleString("ko-KR")}</td>
            <td>{row.rlen.toLocaleString("ko-KR")}</td>
            <td class="text-left min-w-[70ch] whitespace-normal">{row.sflag == '1' ? row.rdata : row.errinfo}</td>
            <td class="asis text-center">{row.o_tlabel}</td>
            <td class="asis text-center max-w-[3rem]"
              >{RSP_RST_DSCD[row.o_col1]}</td
            >
            <td class="asis w-[12ch]">{row.o_stime}</td>
            <td class="asis">{row.o_svctime.toLocaleString("ko-KR")}</td>
            <td class="asis">{row.o_rlen.toLocaleString("ko-KR")}</td>
            <td class="asis text-left min-w-[70ch]">{row.o_rdata}</td>
            <td>{(row.svctime - row.o_svctime).toLocaleString("ko-KR")}</td>
          </tr>
        {/each}
        <!-- {:catch error}
          <p style="color: red">{error.message}</p>
        {/await} -->
      </tbody>
    </table>
  </div>
</main>
<DetailTR2 bind:vid2 {pid2} {parr2} bind:pidx2 />
{#if 0}
<Modal bind:show={showModal} wd="300px" hd="240px" clsv="top-[40%]">
  <div
    class="flex flex-col from-amber-100 via-sky-300 to-sky-500 bg-gradient-to-br"
  >
    <h2 class="mx-auto mt-6 text-center text-xl text-blue-800 font-bold">
      유형별 건수
    </h2>
    <hr />
    <table class="font-[12px] text-gray-900">
      <thead>
        <tr class="bg-amber-200 font-bold">
          <th>응답일치 - 데이터일치 - TOBE응답 - ASIS응답</th>
          <th>건수</th>
        </tr>
      </thead>
      <tbody>
        {#each Object.entries(typelist).sort((a, b) => b[1] - a[1]) as [k, v]}
          <tr class="bg-gray-100 font-semibold ">
            <td
              tabindex="0"
              class="text-left cursor-pointer"
              onclick={(v) => {
                if (v.currentTarget.innerText === "** 합 계 **")
                  dtls = dtlsall.slice();
                else
                  dtls = dtlsall.filter(
                    (r) => r.filterv == v.currentTarget.innerText,
                  );
              }}>{k}</td
            >
            <td>{v}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</Modal>
{/if}
<style>
  tbody td {
    text-align: right;
  }
  .text-left {
    text-align: left;
  }
  .text-center {
    text-align: center;
  }
  .selected {
    @apply bg-gray-100 font-bold outline-2 outline outline-rose-800 outline-offset-[-1px];
  }

  .asis {
    @apply bg-gray-100;
  }

  .d1 {
     @apply bg-red-100 ;
  }

</style>
