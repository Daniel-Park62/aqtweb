<script>

  // @ts-nocheck



  import Chart from "chart.js/auto";

  import ChartDataLabels from "chartjs-plugin-datalabels";

  import { onMount, onDestroy } from "svelte";

  import { rooturl } from "../aqtstore";

  // 플러그인 등록

  Chart.register(ChartDataLabels);



  let { page, selData } = $props();

  let ctx, chartx, chartCanvas;

  let setConfig = false;



  let config = {

    type: "bar",

    data: {

      datasets: [

        {

          label: "대상",

          backgroundColor: ["#4427ee"], // 색상

          borderRadius: 10,

        },

        {

          label: "이행",

          backgroundColor: ["#ff6384"],

          borderRadius: 10,

        },

      ],

    },

    options: {

      interaction: {

        mode: "index",

        intersect: false,

      },

      scales: {

        x: {

          ticks: {

            color: "white", // X축 레이블 글씨 색상 설정

          },

          grid: {

            display: true, // 그리드 표시 여부

            color: "gray", // 그리드 색상

          },

        },

        y: {

          ticks: {

            color: "white", // X축 레이블 글씨 색상 설정

          },

          grid: {

            display: true, // 그리드 표시 여부

            color: "gray", // 그리드 색상

          },

        },

      },

      plugins: {

        datalabels: {

          color: ["white"], // 텍스트 색상

          font: { size: 14 },

          formatter: function (v, context) {

            let num = parseFloat(v);



            if (isNaN(num) || num === 0) {

              return "";

            }



            if (context.datasetIndex === 1) {

              const targetDataset = context.chart.data.datasets[0];

              const targetValue =

parseFloat(targetDataset.data[context.dataIndex]);



              if (!isNaN(targetValue) && targetValue > 0) {

                const percentage = ((num / targetValue) * 100).toFixed(1);

                return `${num.toLocaleString()}\n(${percentage}%)`;

              }

            }



            return num.toLocaleString();

          },

          textAlign: "center",

        },

        title: {

          display: true,

          text: "",

          font: { size: 20, weight: "normal" },

          color: "#fef9c3",

        },

        legend: {

          display: true, // 범례 표시 여부

          labels: { color: "#fff" },

          boxWidth: 14,

        },

      },

    },

  };







  function setChartConfig(rdata) {

    if (setConfig) return;



    if (page === "S") {

      config.data.datasets[1].label = "완료";



      if (config.data.datasets.length == 2) {

          config.data.datasets.push({

            label: "오류", // 두 번째 데이터셋

            backgroundColor: ["#b604ce"],

            borderRadius: 10,

          });



        }



      config.options.scales.x.stacked = true;

      config.options.scales.y.stacked = true;



      config.data.datasets[0].stack = "group1";

      config.data.datasets[1].stack = "group2";

      config.data.datasets[2].stack = "group2";

      //config.data.datasets[3].stack = "group2";



      config.data.datasets[2].color = "black";



      config.options.plugins.title.text = "업무별 테스트 진행 현황";

    } else if (page === "T") {

      config.data.datasets[1].label = "완료";



      if (config.data.datasets.length == 2) {

          config.data.datasets.push({

            label: "오류", // 두 번째 데이터셋

            backgroundColor: ["#b604ce"],

            borderRadius: 10,

          });



        }



      config.options.scales.x.stacked = true;

      config.options.scales.y.stacked = true;



      config.data.datasets[0].stack = "group1";

      config.data.datasets[1].stack = "group2";

      config.data.datasets[2].stack = "group2";

      //config.data.datasets[3].stack = "group2";



      config.data.datasets[2].color = "black";



      config.options.plugins.title.text = "업무별 전환 진행 현황";

    }

    setConfig = true;

  }



  function chartDraw(rdata) {

    setChartConfig(rdata);







      let APPID = [];

      let TEST_TOT = [];

      let TEST_COMPLETE = [];

      let TEST_ERROR = [];

      let TEST_DELAY = [];

      let TRANS_TOT = [];

      let TRANS_COMPLETE = [];

      let TRANS_ERROR = [];

      let TRANS_DELAY = [];



      rdata.dash.forEach((element) => {

        APPID.push(element.APPID);

        TEST_TOT.push(element.TEST_TOT);

        TEST_COMPLETE.push(element.TEST_COMPLETE);

        TEST_ERROR.push(element.TEST_ERROR);

        TEST_DELAY.push((element.TEST_TOT - element.TEST_COMPLETE -

element.TEST_ERROR));



        TRANS_TOT.push(element.TRANS_TOT);

        TRANS_COMPLETE.push(element.TRANS_COMPLETE);

        TRANS_ERROR.push(element.TRANS_ERROR);

        TRANS_DELAY.push((element.TRANS_TOT - element.TRANS_COMPLETE -

element.TRANS_ERROR));



      });



      config.data.labels = APPID;

      if (page === "T") {

        config.data.datasets[0].data = TRANS_TOT;

        config.data.datasets[1].data = TRANS_COMPLETE;

        config.data.datasets[2].data = TRANS_ERROR;

        //config.data.datasets[3].data = TRANS_DELAY;

      } else {

        config.data.datasets[0].data = TEST_TOT;

        config.data.datasets[1].data = TEST_COMPLETE;

        config.data.datasets[2].data = TEST_ERROR;

        //config.data.datasets[3].data = TEST_DELAY;

      }





    chartx.update();

  }



  onMount(async () => {

    ctx = chartCanvas.getContext("2d");

    chartx = new Chart(ctx, config);

    chartDraw(selData);

  });

</script>



<canvas bind:this={chartCanvas} id="myChart" class="flex"></canvas>

