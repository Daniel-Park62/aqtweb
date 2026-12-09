<script>
  import { onMount } from "svelte";
  import { userid } from "../aqtstore" ;

  let rdata = Promise.resolve([]);
  let jobsts = 0;

  let curRow = {};

  function updateConfig() {
    let {
      aqttype,
      ptype,
      dstf,
      otherOpt,
      tcode,
      dstip,
      dstport,
      svcid,
      otherCond,
      norcv,
      dbskip,
      maxcnt,
      dstv,
      jobId,
      orderOpt,
      scrip,
      conn
    } = curRow;
    
    // console.log(curRow) ;

    fetch("/aqtSetup", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        aqttype,
        ptype,
        dstf,
        otherOpt,
        tcode,
        dstip,
        dstport,
        svcid,
        otherCond,
        norcv,
        dbskip,
        maxcnt,
        dstv,
        jobId,
        orderOpt,
        scrip,
        conn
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

  async function getdata() {
    const res = await fetch("/aqtSetup");
    if (res.status === 200) {
      curRow = await res.json();
    } else {
      throw new Error(res.statusText);
    }
  }

  onMount(async () => {
    getdata();
  });
</script>

<div class="main">
  <div class="items">
    <div class="item in_label">aqttype : </div>
    <input class="item in_value"  bind:value={curRow.aqttype} />
    <div class="item in_label">ptype : </div>
    <input class="item in_value"  bind:value={curRow.ptype} />
    <div class="item in_label">dstf : </div>
    <input class="item in_value"  bind:value={curRow.dstf} />
    <div class="item in_label">otherOpt : </div>
    <input class="item in_value"  bind:value={curRow.otherOpt} />
    <div class="item in_label">tcode : </div>
    <input class="item in_value"  bind:value={curRow.tcode} />
    <div class="item in_label">dstip : </div>
    <input class="item in_value"  bind:value={curRow.dstip} />
    <div class="item in_label">dstport : </div>
    <input class="item in_value"  bind:value={curRow.dstport} />
    <div class="item in_label">svcid : </div>
    <input class="item in_value"  bind:value={curRow.svcid} />
    <div class="item in_label">otherCond : </div>
    <input class="item in_value"  bind:value={curRow.otherCond} />
    <div class="item in_label">norcv : </div>
    <input class="item in_value"  bind:value={curRow.norcv} />
    <div class="item in_label">dbskip : </div>
    <input class="item in_value"  bind:value={curRow.dbskip} />
    <div class="item in_label">maxcnt : </div>
    <input class="item in_value"  bind:value={curRow.maxcnt} />
    <div class="item in_label">dstv : </div>
    <input class="item in_value"  bind:value={curRow.dstv} />
    <div class="item in_label">jobId : </div>
    <input class="item in_value"  bind:value={curRow.jobId} />
    <div class="item in_label">orderOpt : </div>
    <input class="item in_value"  bind:value={curRow.orderOpt} />
    <div class="item in_label">scrip : </div>
    <input class="item in_value"  bind:value={curRow.scrip} />
    <div class="item in_label">conn : </div>
    <input class="item in_value"  bind:value={curRow.conn} />
  </div>
  <div>
    <button on:click={updateConfig}>저장</button>
  </div>
  <hr />
  <hr />

</div>

<style>
  .main {
    max-height: 100%;
    overflow: auto;
  }

  .items {
    display: grid;
    grid-template-columns:  9rem 1fr ;
    gap: 3px 10px;
    align-content: start;
    /* align-items: center; */
    margin: 10px;
  }

  .item {
    vertical-align: text-bottom;
  }

  .in_value:not(textarea) {
    border: 1px solid silver;
    border-radius: 5px;
    height: 2em;
    width: 90%;
  }
  .in_label {
    text-align: end;
    font-weight: bold;
    vertical-align: text-bottom;
  }
  .grp {
    /* border: 1px solid rgb(235, 233, 233); */
    grid-template-columns:  10rem auto auto 6rem;
    margin: 10px 10px ;
    display: grid;
    column-gap: 10px;
    height:2.2em;
    width : 100%;
  }

</style>
