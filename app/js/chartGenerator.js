/**
 * chartGenerator.js
 * グラフ生成を担当するモジュール
 */

const ChartGenerator = (() => {
  // プライベート変数
  let currentChart = null;
  const chartCanvas = document.getElementById('chart-canvas');
  const chartContainer = document.getElementById('chart-container');
  
  /**
   * グラフを生成する
   * @param {Object} tableData - テーブルデータ
   * @param {Object} config - グラフ設定（チャートタイプ、軸設定など）
   * @returns {Object} Chart.jsチャートインスタンス
   */
  const generateChart = (tableData, config) => {
    const { chartType, xAxis, yAxis, tableName } = config;
    
    // 以前のチャートがあれば破棄
    if (currentChart) {
      currentChart.destroy();
    }
    
    // データがない場合
    if (!tableData || !tableData[0] || tableData.length < 2) {
      chartContainer.style.display = 'none';
      return null;
    }
    
    const headers = tableData[0];
    const dataRows = tableData.slice(1);
    
    // x軸ラベルとデータの準備
    const xAxisData = dataRows.map(row => row[xAxis] ?? '');
    const xAxisLabel = headers[xAxis] || 'X軸';
    
    // グラフデータセットの構築
    const datasets = yAxis.map((yColIndex, i) => {
      const yData = dataRows.map(row => {
        const val = row[yColIndex];
        return val !== null ? val : null;
      });
      const yAxisLabel = headers[yColIndex] || `Y軸${i+1}`;
      
      // 基本色設定（色数に制限があるため循環させる）
      const colorIndex = i % 10;
      const baseColor = getColorByIndex(colorIndex);
      
      return {
        label: yAxisLabel,
        data: chartType === 'scatter' ? 
              xAxisData.map((x, idx) => ({ x: Number(x) || 0, y: Number(yData[idx]) || 0 })) : 
              yData,
        backgroundColor: `rgba(${baseColor}, 0.5)`,
        borderColor: `rgba(${baseColor}, 1)`,
        borderWidth: 1,
        fill: false,
        tension: 0.4
      };
    });
    
    // グラフタイプに基づいて設定を調整
    let chartConfig = {
      type: chartType,
      data: {
        labels: chartType === 'scatter' ? null : xAxisData,
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: tableName || 'データグラフ',
            font: {
              size: 16
            }
          },
          legend: {
            position: 'top'
          },
          tooltip: {
            mode: 'index',
            intersect: false
          }
        }
      }
    };
    
    // グラフタイプに応じた追加設定
    switch (chartType) {
      case 'line':
        chartConfig.options.scales = {
          x: {
            title: {
              display: true,
              text: xAxisLabel
            }
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: yAxis.length === 1 ? headers[yAxis[0]] || 'Y軸' : '値'
            }
          }
        };
        break;
        
      case 'bar':
        chartConfig.options.scales = {
          x: {
            title: {
              display: true,
              text: xAxisLabel
            }
          },
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: yAxis.length === 1 ? headers[yAxis[0]] || 'Y軸' : '値'
            }
          }
        };
        // バーグラフの場合、複数系列のときはグループ化
        if (yAxis.length > 1) {
          chartConfig.options.scales.x.stacked = false;
          chartConfig.options.scales.y.stacked = false;
        }
        break;
        
      case 'pie':
        // 円グラフの場合は最初のY軸のみ使用
        chartConfig.data.labels = xAxisData;
        chartConfig.data.datasets = [{
          label: headers[yAxis[0]] || 'データ',
          data: dataRows.map(row => row[yAxis[0]]),
          backgroundColor: xAxisData.map((_, i) => {
            const colorIndex = i % 10;
            return `rgba(${getColorByIndex(colorIndex)}, 0.7)`;
          })
        }];
        chartConfig.options.plugins.legend.position = 'right';
        break;
        
      case 'scatter':
        chartConfig.options.scales = {
          x: {
            type: 'linear',
            position: 'bottom',
            title: {
              display: true,
              text: xAxisLabel
            }
          },
          y: {
            title: {
              display: true,
              text: yAxis.length === 1 ? headers[yAxis[0]] || 'Y軸' : '値'
            }
          }
        };
        break;
    }
    
    // Chart.jsを使ってグラフを描画
    chartContainer.style.display = '';
    currentChart = new Chart(chartCanvas, chartConfig);
    
    // Export機能のセットアップ
    setupExportButtons(tableData, headers, config);
    
    return currentChart;
  };
  
  /**
   * エクスポートボタンのセットアップ
   */
  const setupExportButtons = (tableData, headers, config) => {
    // PNG保存ボタン
    document.getElementById('export-png-btn').onclick = () => {
      if (!currentChart) return;
      
      // canvasをPNG URLに変換
      const url = chartCanvas.toDataURL('image/png');
      
      // ダウンロードリンク作成
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.tableName || 'chart'}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    };
    
    // CSV保存ボタン
    document.getElementById('export-csv-btn').onclick = () => {
      if (!tableData || !headers) return;
      
      // CSVデータ作成
      const csvContent = [
        headers.join(','),
        ...tableData.slice(1).map(row => row.join(','))
      ].join('\n');
      
      // データURIスキーマに変換
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      
      // ダウンロードリンク作成
      const a = document.createElement('a');
      a.href = url;
      a.download = `${config.tableName || 'data'}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    };
  };
  
  /**
   * インデックスに基づいて色を返す
   */
  const getColorByIndex = (index) => {
    const colors = [
      '75, 192, 192',  // ティール
      '255, 99, 132',   // 赤
      '54, 162, 235',   // 青
      '255, 206, 86',   // 黄色
      '153, 102, 255',  // 紫
      '255, 159, 64',   // オレンジ
      '199, 199, 199',  // グレー
      '83, 166, 157',   // 青緑
      '128, 133, 233',  // 青紫
      '239, 118, 122'   // サーモンピンク
    ];
    return colors[index];
  };
  
  // パブリックAPI
  return {
    generateChart,
    getCurrentChart: () => currentChart
  };
})();
