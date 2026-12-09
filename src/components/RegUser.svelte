<script>
  import { onMount, tick } from "svelte";
  import { isLogged,LOGLEVEL } from "../aqtstore.js";
  let rdata = $state([]);
  let curRow = $state({});
  let ncount = 0;
  const cols = {
    chk: true,
    pkey: 0,
    usrid: "User",
    host: "Host",
    usrdesc: "사용자명",
    admin: 0,
    apps: "",
    regdt: new Date().toLocaleDateString(),
  };
  const columns = [
    " ",
    "UserId ",
    "Host",
    "사용자명",
    "사용유형",
    "접근가능업무",
    "등록일",
  ];

  function updUser() {
    const upds = rdata
      .filter((r) => r.chk && r.pkey != 0)
      .map((r) => {
        delete r.chk;
        delete r.regdt;
        return r;
      });
    const inss = rdata
      .filter((r) => r.chk && r.pkey == 0)
      .map((r) => {
        delete r.chk;
        delete r.regdt;
        return r;
      });
    // console.log("upds:", upds);
    fetch("/tuser", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        upd: upds,
        ins: inss,
      }),
    })
      .then(async (res) => {
        let rmsg = await res.json();
        alert(rmsg.message);
        if (res.status < 300) {
          getdata();
        }
      })
      .catch((err) => {
        alert("error:" + err.message);
      });
  }

  function delUser() {
    const delcodes = rdata
      .filter((r) => r.chk && r.pkey > 0)
      .map((r) => r.pkey);

    if (delcodes.length == 0) return;
    // console.log("del code:", delcodes) ;
    fetch("/tuser", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        pkeys: delcodes,
      }),
    })
      .then(async (res) => {
        //        let rmsg = await res.json();
        if (res.status < 400) {
          alert("정상 삭제되었습니다");
          getdata();
        }
      })
      .catch((err) => {
        throw err;
      });
  }
  async function getdata() {
    const res = await fetch("/tuser");
    if (res.status === 200) {
      const rows = await res.json();
      rdata = rows.map((r) => {
        r.chk = false;
        return r;
      });
    } else {
      throw new Error(res.statusText);
    }
  }

  onMount(getdata);
  let tblbody = $state();
  async function addRow() {
    cols.regdt = new Date().toLocaleString("lt");
    rdata = [...rdata, { ...cols }];

    await tick();
    if (tblbody) {
      const lastRow = tblbody.lastElementChild;
      lastRow.click();
      // 필요 시 스크롤 이동
      lastRow.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }
</script>

<main class="h-full box-border">
  <div class="headpan ">
    <button disabled={$isLogged < LOGLEVEL.ADMIN} onclick={addRow}>추가</button>
    <button disabled={$isLogged < LOGLEVEL.ADMIN} class="btn-delete" onclick={delUser}>선택삭제</button>
    <button disabled={$isLogged < LOGLEVEL.ADMIN} onclick={updUser}>적용</button>
    <button onclick={getdata}>적용취소</button>
  </div>
  <div class="flex-[1_1_0] h-[calc(100%-50px)] w-full overflow-y-auto">
    <table class="w-[98%]">
      <thead>
        <tr>
          {#each columns as column}
            <th>
              {column}
            </th>
          {/each}
        </tr>
      </thead>
      <tbody bind:this={tblbody}>
        {#each rdata as row,ix}
          <tr onclick={() => (curRow = row)}>
            <td><input type="checkbox" bind:checked={row.chk} /></td>
            {#if row.pkey === 0}
              <td
                tabindex="0"
                class="usrid w-[10rem]"
                contenteditable="true"
                bind:textContent={row.usrid}
              ></td>
            {:else}
              <td class="usrid w-[10rem]">{row.usrid}</td>
            {/if}
            <td
              class="host w-[15rem]"
              contenteditable
              bind:textContent={row.host}
            ></td>
            <td
              contenteditable
              class="usrdesc w-[20%]"
              bind:textContent={row.usrdesc}
            ></td>
            <!-- <td><input type="checkbox" bind:checked={row.admin} /></td> -->
            <td class="border align-middle w-72">
              <div class="w-full flex justify-center items-center  border-0 whitespace-nowrap">
                <label for="lvl1">조회</label><input id="lvl1" class="radio radio-accent w-6 mr-4" type="radio" name={ix.toString()} bind:group={row.admin} value={0} >
                <label for="lvl2">Tester</label><input id="lvl2" class="radio radio-accent w-6 mr-4" type="radio" name={ix.toString()} bind:group={row.admin} value={1} >
                <label for="admin">Admin</label><input id="admin" class="radio radio-accent w-6" type="radio" name={ix.toString()} bind:group={row.admin} value={2} >
              </div>
            </td>

            <td contenteditable="true" class="apps" bind:textContent={row.apps}
            ></td>
            <td>{row.regdt}</td>
            {#if curRow === row}
              <td>◀</td>
            {/if}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</main>

<style>
  .usrdesc {
    word-break: break-all;
  }
  div > button {
    @apply w-24
  }

  div > label {
    @apply bg-transparent border-none
  }
</style>
