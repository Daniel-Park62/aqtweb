<script>

  import { onMount } from "svelte";

  import TidList from "./TidList.svelte";

  import { Doughnut } from "svelte-chartjs";

  import ChartDataLabels from "chartjs-plugin-datalabels";

  import {

    Chart as ChartJS,

    Title,

    Tooltip,

    Legend,

    ArcElement,

    CategoryScale,

  } from "chart.js";



  ChartJS.register(

    Title,

    Tooltip,

    Legend,

    ArcElement,

    CategoryScale,

    ChartDataLabels,

  );

  ChartJS.register({

    id: "doughnutInnerText",

    afterDraw: (chart, args, options) => {

      const {

        ctx,

        chartArea: { width, height },

      } = chart;



      ctx.restore();

      ctx.font = "14px sans-serif";

      ctx.textBaseline = "top";

      ctx.fillStyle = "#6a40ff" ;

      const ltext =

        "총 " +

        (

          chart.data.datasets[0].data[0] + chart.data.datasets[0].data[1]

        ).toLocaleString() +

        "건";

      let textX = Math.round((width - ctx.measureText(ltext).width) / 2),

        textY = height + 5;



      ctx.fillText(ltext, textX, textY);

      // console.log("espnVal", espnVal, textX, textY) ;

      const espnVal =

        (

          (chart.data.datasets[0].data[0] * 100) /

          (chart.data.datasets[0].data[0] + chart.data.datasets[0].data[1])

        ).toFixed(2) + "%";

      if (espnVal) {

        textX = Math.round((width - ctx.measureText(espnVal).width) / 2);

        ctx.font = "bold 16px sans-serif";



        ctx.fillText(espnVal, textX, textY - 17);

        // console.log("espnVal", espnVal, textX, textY) ;

      }

      ctx.save();

    },

  });



  const formatf = (v, ctx) => {

    const vsum =

      ctx.chart.data.datasets[0].data[0] +

ctx.chart.data.datasets[0].data[1];

    if (v === 0 || (v * 100) / vsum < 5) return "";



    return (

      ctx.chart.data.labels[ctx.dataIndex].padStart(7, " ") +

      v.toLocaleString().padStart(6, " ") +

      " 건"

    );

  };



  const options = {

    responsive: false,

    aspectRatio: 1.8,

    maintainAspectRatio: false,

    onResize: function (chart, size) {

      chart.update();

    },

    plugins: {

      legend: {

        display: false,

      },

      tooltip: {

        enabled: false,

      },

      title: {

        display: true,

        color: "#272EF5",

        text: "[ 누적진척율 ]",

        font: { size: 12, weight: "bolder" },

        padding: { top: 5, left: 0, right: 0, bottom: 0 },

      },

      datalabels: {

        color: "darkblue",

        align: "center",

        display: true,

        font: {

          size: 11,

          weight: "lighter",

          family: "Verdana",

        },

        formatter: formatf,

      },

    },

    animation: false,

  };



  const data = {

    clabel: "누적진척율",

    labels: ["수행서비스\n", "미수행서비스\n"],

    datasets: [

      {

        data: [300, 50],

        backgroundColor: ["#ed487f", "#46BFBD", "#FDB45C"],

        hoverBackgroundColor: ["#FF5A5E", "#5AD3D1", "#FFC870"],

        circumference: 180, // 도넛 반 자르기

        rotation: 270,

        cutout: "55%",

        borderRadius: 5,

      },

    ],

  };

  const data2 = structuredClone(data); // JSON.parse(JSON.stringify(data)) ;

  data2.clabel = "테스트성공률";

  data2.labels = ["성공건수\n", "실패건수\n"];

  data2.datasets[0].backgroundColor = ["#F7464A", "#8BE8E7"];

  const data3 = structuredClone(data); // JSON.parse(JSON.stringify(data));

  const data4 = structuredClone(data2); // JSON.parse(JSON.stringify(data));

  const options2 = JSON.parse(JSON.stringify(options));

  options2.plugins.title.text = "[ 테스트성공률 ]";

  options2.plugins.datalabels.formatter = formatf;



  let tick = 0;

  // $: getdata(tick);



  let tcode;

  let svccnt = 999;

  let datas = {

    svccnt: 0,

    rows: [

      { lvl: "1", svc_cnt: 0 },

      { lvl: "2", svc_cnt: 0 },

    ],

  };



  function getdata() {

    datas = {svccnt: 0, rows:[]};

    // const res = await fetch($rooturl + "/dashboard/summary");



    const socket = new WebSocket('ws://' + window.location.host +

'/dashboard');



    socket.onopen = function(e) {

      socket.send('{"type":1}'); // 데이터 전송

    };



    socket.{

      datas = JSON.parse(event.data);

      // console.log(datas) ;



    // if (res.ok) {

      data.datasets[0].data[0] = datas.rows[0].svc_cnt * 1;

      data.datasets[0].data[1] = datas.svccnt - datas.rows[0].svc_cnt * 1;



      data2.datasets[0].data[0] = datas.rows[0].scnt * 1;

      data2.datasets[0].data[1] =

        datas.rows[0].data_cnt * 1 - datas.rows[0].scnt * 1;

      data3.datasets[0].data[0] = datas.rows[1].svc_cnt * 1;

      data3.datasets[0].data[1] = datas.svccnt - datas.rows[1].svc_cnt * 1;

      data4.datasets[0].data[0] = datas.rows[1].scnt * 1;

      data4.datasets[0].data[1] =

      datas.rows[1].data_cnt * 1 - datas.rows[1].scnt * 1;

    }

    socket.{

      console.log(`[error] ${error.message}`);

    };

    return () => { socket.close() };

  }



  onMount(getdata);

</script>



<!-- svelte-ignore a11y_click_events_have_key_events -->

<!-- svelte-ignore a11y_no_static_element_interactions -->

<div class="main" >

  <div class="container">

    <div class="subm">

      <div class="cap">단위테스트</div>

      <div class="items">

        <div class="item1 item">

          <Doughnut

            {data}

            {options}

            plugins={[ChartDataLabels]}

            height="120vh"

          />

        </div>



        <div class="item2 item">

          <Doughnut

            data={data2}

            options={options2}

            plugins={[ChartDataLabels]}

            height="120vh"

          />

        </div>

      </div>

    </div>

    <img class='w-10 cursor-pointer' =>tick+=1} src="/images/refresh.svg"

title="다시조회" />

    <div class="subm">

      <div class="cap">통합테스트</div>

      <div class="items">

        <div class="item1 item">

          <Doughnut

            data={data3}

            {options}

            plugins={[ChartDataLabels]}

            height="120vh"

          />

        </div>



        <div class="item2 item">

          <Doughnut

            data={data4}

            options={options2}

            plugins={[ChartDataLabels]}

            height="120vh"

          />

        </div>

      </div>

    </div>

  </div>

  <div class="tlist"><TidList bind:tick /></div>

</div>



<style>

  .main {

    height: 90%;

    display: flex;

    flex-direction: column;

  }

  .container {

    display: flex;

    /* flex-basis: 183px; */

    margin: 0%;

    height: auto;

    justify-content: space-evenly;

  }

  .items {

    display: flex;

    margin: 0%;

    height: auto;

    justify-content: space-evenly;

  }



  .subm {

    flex: 1 1 0;

    padding: 0.5em;

    text-align: left;

    color: #3455a3;

  }

  .subm > .cap {

    padding: 0 1em;

    color: rgb(108, 107, 107);

    font-family: "맑은 고딕";

    font-weight: bold;

    font-size: 1.4rem;

  }



  .item {

    border: solid 1px #e4e4ed;

    box-shadow: 3px 3px 5px #8585a8;

    border-radius: 6px;

    flex: 1 1 0;

    margin: 0 1em;

    padding: 0.3em 1em;

    font-size: 1.2rem;

    justify-content: center;

  }

  .tlist {

    /* max-height: 85%; */

    flex: 1;

    overflow-y: auto;

  }

  /* .item .per {

    font-size: 1.5rem;

    font-weight: bold;

    color: #6a40ff;

  }

  .item2 .per {

    color: #e19ae1;

  }

  .item span {

    display: inline-block;

    text-align: right;

    width: 4rem;

    font-size: 1rem;

  }

  .item .lbl {

    width: 6rem;

  } */



</style>

