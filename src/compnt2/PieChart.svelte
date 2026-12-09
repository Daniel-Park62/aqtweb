<script lang="ts">
  // @ts-nocheck

  import Chart, { Legend } from "chart.js/auto";
  import { onMount } from "svelte";
  import ChartDataLabels from "chartjs-plugin-datalabels";
  import { rooturl } from "../aqtstore";

  // 플러그인 등록
  Chart.register(ChartDataLabels);

  let { page, selData, title } = $props();
  let ctx, chartx, chartCanvas;
  let setConfig = false;

  let marginLegend = {
    id: "marginLegend",
    beforeInit(chart, legend, options) {
      // console.log(chart.legend.fit);
      const fitValue = chart.legend.fit;

      chart.legend.fit = function fit() {
        fitValue.bind(chart.legend)();
        // return this.width +=50;
      };
    },
  };

  let config = {
    type: "pie",
    dispatchEvent,
    alert: "items-center",
    data: {
      labels: [],
      datasets: [
        {
          backgroundColor: [
            "#ff6384",
            "#b604ce",
            "#3cba9f",
            "#e8c3b9",
            "#c45850",
          ],
          data: [],
          borderWidth: 0,
        },
      ],
    },

    options: {
      plugins: {
        legend: {
          display: true,
          rtl: true,
          position: "right",
          labels: {
            color: "white",
            boxWidth: 16,
            font: {
              size: 16, // 범례 폰트 크기 조정
            },
          },
        },
        title: {
          display: true,
          text: "",
          font: { size: 20, weight: "normal" },
          color: "#fef9c3",
        },
        datalabels: {
          color: "white", // 텍스트 색상
          font: { size: 22 }, 
          textAlign: "center", 
          formatter: function (v, context) {
            let num = parseFloat(v); 

            if (!isNaN(num) && num !== 0) {
              const index = context.dataIndex;
              const label = context.chart.data.labels[index];

              if (label === "완료") {
                const dataArr = context.chart.data.datasets[0].data;
                const total = dataArr.reduce((a, b) => a + parseFloat(b || 0), 0);
                const percentage = total > 0 ? ((num / total) * 100).toFixed(1) : 0;
                
                return `${num.toLocaleString()}\n(${percentage}%)`;
              }

              return num.toLocaleString(); 
            }

            return "";
        },
        },
        layout: {
          margin: {
            left: 100,
          },
        },
      },
    },
  };



  function setChartConfig(rdata) {
    if (setConfig) return;

    let labels = [];

    if (page === "S") {
      labels = ["완료", "오류", "미테스트"];
    } else {
      labels = ["완료", "오류", "미전환"];
    }

    config.data.labels = labels;
    setConfig = true;
  }

  function chartDraw(rdata) {
    setChartConfig(rdata);

    let labels = [];
    let datas = [];
    
    /*
    if (page === "S") {
      datas = [rdata[0].scnt, rdata[0].nocnt, rdata[0].delay];
    } else {
      //테스트
      datas = [rdata[0].scnt, rdata[0].nocnt, rdata[0].delay];
    }
    
    let totCnt = rdata[0].tcnt.toLocaleString();

    config.data.datasets[0].data = datas;
    config.options.plugins.title.text = (title === undefined ? "" : title) + " 대상 " + totCnt + "건";
    */
    var TRANS_TOT = 0;
    var TRANS_COMPLETE = 0;
    var TRANS_ERROR = 0;
    
    var TEST_TOT = 0;
    var TEST_COMPLETE = 0;
    var TEST_ERROR = 0;
    // console.log(rdata.dash);
    rdata.dash.forEach((element) => {
      // console.log("element.TRANS_TOT:" + element.TRANS_TOT);
      TRANS_TOT += element.TRANS_TOT;
      TRANS_COMPLETE += element.TRANS_COMPLETE;
      TRANS_ERROR += element.TRANS_ERROR;

      TEST_TOT += element.TEST_TOT;
      TEST_COMPLETE += element.TEST_COMPLETE;
      TEST_ERROR += element.TEST_ERROR;
    });
    if (page === "S") {
      datas = [TEST_COMPLETE, TEST_ERROR, TEST_TOT - TEST_COMPLETE - TEST_ERROR];
    config.options.plugins.title.text = (title === undefined ? "" : title) + " 대상 " + TEST_TOT.toLocaleString() + "건";
    }else{
      datas = [TRANS_COMPLETE, TRANS_ERROR, TRANS_TOT - TRANS_COMPLETE - TRANS_ERROR];
    config.options.plugins.title.text = (title === undefined ? "" : title) + " 대상 " + TRANS_TOT.toLocaleString() + "건";
    }
    config.data.datasets[0].data = datas;
    // console.log("datas: " + datas);
    chartx.update();
  }

  onMount(async () => {
    ctx = chartCanvas.getContext("2d");
    chartx = new Chart(ctx, config);
    chartDraw(selData);
  });
</script>

<canvas bind:this={chartCanvas} id="myChart"></canvas>
