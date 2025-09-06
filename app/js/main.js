/**
 * main.js
 * アプリケーションのメイン処理を担当するモジュール
 */

const Main = (() => {
  // プライベート変数
  let currentTables = [];
  let currentWorkbook = null;
  let selectedTableIndex = -1;
  let selectedTableIndices = []; // 複数表選択用
  let isMultiTableMode = false; // 複数表選択モード
  
  // DOM要素
  const tablesList = document.getElementById('tables-list');
  const graphSettingsContainer = document.getElementById('graph-settings-container');
  const dataPreviewContainer = document.getElementById('data-preview-container');
  const dataPreviewTable = document.getElementById('data-preview-table');
  const tableNameDisplay = document.getElementById('table-name-display');
  const xAxisSelect = document.getElementById('x-axis-select');
  const yAxisSelect = document.getElementById('y-axis-select');
  const chartTypeSelect = document.getElementById('chart-type-select');
  const generateChartBtn = document.getElementById('generate-chart-btn');
  const chartContainer = document.getElementById('chart-container');
  const helpBtn = document.getElementById('help-btn');
  const enableMultiTableCheckbox = document.getElementById('enable-multi-table');
  const selectedTablesContainer = document.getElementById('selected-tables-container');
  const selectedTablesList = document.getElementById('selected-tables-list');
  
  // 初期化
  const init = () => {
    // ファイルハンドラを初期化
    FileHandler.init();
    
    // イベントリスナーを設定
    generateChartBtn.addEventListener('click', handleGenerateChart);
    chartTypeSelect.addEventListener('change', handleChartTypeChange);
    helpBtn.addEventListener('click', showHelpModal);
    
    // 複数表選択モードの切り替え
    if (enableMultiTableCheckbox) {
      enableMultiTableCheckbox.addEventListener('change', (e) => {
        isMultiTableMode = e.target.checked;
        selectedTableIndices = isMultiTableMode ? [] : [];
        selectedTableIndex = -1;
        
        if (isMultiTableMode) {
          selectedTablesContainer.style.display = '';
        } else {
          selectedTablesContainer.style.display = 'none';
        }
        
        // 表リストを再レンダリング
        renderTablesList();
        
        // 複数選択モードになったらグラフ設定を非表示
        if (isMultiTableMode) {
          graphSettingsContainer.style.display = 'none';
          updateSelectedTablesList();
        } else {
          // 単一選択モードに戻したときの処理
          if (currentTables.length > 0) {
            selectTable(0);
          }
        }
      });
    }
    enableMultiTableCheckbox.addEventListener('change', (e) => {
      isMultiTableMode = e.target.checked;
      
      if (isMultiTableMode) {
        selectedTablesContainer.style.display = '';
        updateSelectedTablesList();
      } else {
        selectedTablesContainer.style.display = 'none';
        selectedTableIndices = [];
        
        // 単一選択モードに戻す
        if (selectedTableIndex !== -1) {
          selectTable(selectedTableIndex);
        }
      }
      
      // 表リストの選択状態を更新
      renderTablesList();
    });
    
    // Bootstrap modalの初期化
    new bootstrap.Modal(document.getElementById('help-modal'));
  };
  
  /**
   * 表が検出された際のコールバック
   */
  const onTablesDetected = (tables, workbook) => {
    currentTables = tables;
    currentWorkbook = workbook;
    
    // 表リストをレンダリング
    renderTablesList();
    
    // 最初の表を選択
    if (tables.length > 0) {
      selectTable(0);
    }
  };
  
  /**
   * 表リストをレンダリング
   */
  const renderTablesList = () => {
    tablesList.innerHTML = '';
    
    if (currentTables.length === 0) {
      tablesList.innerHTML = '<div class="text-muted text-center py-3">表が見つかりませんでした</div>';
      return;
    }
    
    currentTables.forEach((table, index) => {
      const item = document.createElement('a');
      item.href = '#';
      item.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
      
      // 複数選択モードの場合はチェックボックスを追加
      if (isMultiTableMode) {
        const container = document.createElement('div');
        container.className = 'd-flex align-items-center';
        
        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'form-check-input me-2';
        checkbox.checked = selectedTableIndices.includes(index);
        checkbox.onclick = (e) => {
          e.stopPropagation(); // 親要素のクリックイベントを発火させない
          
          const isChecked = e.target.checked;
          if (isChecked) {
            if (!selectedTableIndices.includes(index)) {
              selectedTableIndices.push(index);
            }
          } else {
            const idxPos = selectedTableIndices.indexOf(index);
            if (idxPos !== -1) {
              selectedTableIndices.splice(idxPos, 1);
            }
          }
          
          updateSelectedTablesList();
        };
        
        const label = document.createElement('span');
        label.textContent = table.name;
        
        container.appendChild(checkbox);
        container.appendChild(label);
        item.appendChild(container);
      } else {
        item.textContent = table.name;
        if (index === selectedTableIndex) {
          item.classList.add('active');
        }
      }
      
      item.addEventListener('click', (e) => {
        e.preventDefault();
        
        if (isMultiTableMode) {
          // 複数選択モードの場合は選択状態を切り替え
          const idx = selectedTableIndices.indexOf(index);
          if (idx === -1) {
            selectedTableIndices.push(index);
          } else {
            selectedTableIndices.splice(idx, 1);
          }
          
          // チェックボックスの状態を更新
          const checkbox = item.querySelector('input[type="checkbox"]');
          if (checkbox) {
            checkbox.checked = selectedTableIndices.includes(index);
          }
          
          updateSelectedTablesList();
        } else {
          // 単一選択モード
          selectTable(index);
        }
      });
      
      tablesList.appendChild(item);
    });
  };
  
  /**
   * 選択中の表リストを更新
   */
  const updateSelectedTablesList = () => {
    selectedTablesList.innerHTML = '';
    
    if (selectedTableIndices.length === 0) {
      selectedTablesList.innerHTML = '<li class="list-group-item text-muted">表が選択されていません</li>';
      graphSettingsContainer.style.display = 'none';
      return;
    }
    
    selectedTableIndices.forEach((index) => {
      const table = currentTables[index];
      const item = document.createElement('li');
      item.className = 'list-group-item d-flex justify-content-between align-items-center';
      
      const tableName = document.createElement('span');
      tableName.textContent = table.name;
      
      const removeBtn = document.createElement('button');
      removeBtn.className = 'btn btn-sm btn-outline-danger';
      removeBtn.innerHTML = '&times;';
      removeBtn.onclick = () => {
        const idx = selectedTableIndices.indexOf(index);
        if (idx !== -1) {
          selectedTableIndices.splice(idx, 1);
          updateSelectedTablesList();
          renderTablesList();
        }
      };
      
      item.appendChild(tableName);
      item.appendChild(removeBtn);
      selectedTablesList.appendChild(item);
    });
    
    // 最初の選択表をプレビュー
    if (selectedTableIndices.length > 0) {
      const previewIdx = selectedTableIndices[0];
      setupMultiTableGraphOptions(selectedTableIndices.map(idx => currentTables[idx]));
      renderDataPreview(currentTables[previewIdx].data);
      tableNameDisplay.textContent = selectedTableIndices.length > 1 ? 
        `複数の表（${selectedTableIndices.length}個）` : 
        currentTables[previewIdx].name;
      
      graphSettingsContainer.style.display = '';
    }
  };
  
  /**
   * 表を選択
   */
  const selectTable = (index) => {
    if (index < 0 || index >= currentTables.length) {
      return;
    }
    
    selectedTableIndex = index;
    
    // アクティブクラスを更新
    Array.from(tablesList.children).forEach((item, i) => {
      item.classList.toggle('active', i === index);
    });
    
    // 選択された表のデータを取得
    const table = currentTables[index];
    
    // 表名を表示
    tableNameDisplay.textContent = table.name;
    
    // データプレビューを表示
    renderDataPreview(table.data);
    
    // グラフ設定パネルを表示
    graphSettingsContainer.style.display = '';
    
    // グラフ設定のオプションを準備
    setupGraphOptions(table.data);
    
    // グラフ表示エリアを非表示
    chartContainer.style.display = 'none';
  };
  
  /**
   * データプレビューをレンダリング
   */
  const renderDataPreview = (data) => {
    if (!data || data.length === 0) {
      dataPreviewContainer.style.display = 'none';
      return;
    }
    
    // テーブルの作成
    let html = '<thead><tr>';
    
    // ヘッダー行
    data[0].forEach((cell, i) => {
      html += `<th>${cell !== null ? cell : `列${i+1}`}</th>`;
    });
    
    html += '</tr></thead><tbody>';
    
    // データ行（最大10行まで）
    const maxRows = Math.min(data.length - 1, 10);
    for (let i = 1; i <= maxRows; i++) {
      html += '<tr>';
      data[i].forEach(cell => {
        html += `<td>${cell !== null ? cell : ''}</td>`;
      });
      html += '</tr>';
    }
    
    // 行数が多い場合は省略表示
    if (data.length > 11) {
      html += '<tr><td colspan="' + data[0].length + '" class="text-center text-muted">...</td></tr>';
    }
    
    html += '</tbody>';
    
    dataPreviewTable.innerHTML = html;
    dataPreviewContainer.style.display = '';
  };
  
  /**
   * グラフオプションの設定
   */
  const setupGraphOptions = (data) => {
    if (!data || data.length === 0) return;
    
    // データ分析を実行
    const analysis = DataAnalyzer.analyzeData(data);
    
    // X軸オプション
    xAxisSelect.innerHTML = '';
    
    // ヘッダー行（最初の行）の各列をオプションとして追加
    const headers = data[0] || [];
    headers.forEach((header, index) => {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = header !== null ? header : `列${index+1}`;
      option.selected = index === analysis.recommendedXAxis;
      xAxisSelect.appendChild(option);
    });
    
    // Y軸オプション
    yAxisSelect.innerHTML = '';
    
    // 数値データを含む列のみをY軸として追加
    headers.forEach((header, index) => {
      // 推奨X軸と同じ列は除外
      if (index === analysis.recommendedXAxis) return;
      
      // 数値データを含む列かチェック
      const hasNumericData = data.slice(1).some(row => {
        const value = row[index];
        return value !== null && !isNaN(parseFloat(value));
      });
      
      if (hasNumericData) {
        const option = document.createElement('option');
        option.value = index;
        option.textContent = header !== null ? header : `列${index+1}`;
        option.selected = index === analysis.recommendedYAxis;
        yAxisSelect.appendChild(option);
      }
    });
    
    // グラフタイプ
    chartTypeSelect.value = analysis.recommendedChartType;
    
    // グラフタイプに応じてY軸の複数選択を制御
    handleChartTypeChange();
  };
  
  /**
   * グラフ種類変更ハンドラ
   */
  const handleChartTypeChange = () => {
    const chartType = chartTypeSelect.value;
    
    // 円グラフの場合は複数選択不可
    if (chartType === 'pie') {
      yAxisSelect.multiple = false;
      if (yAxisSelect.options.length > 0) {
        yAxisSelect.selectedIndex = 0;
      }
    } else {
      yAxisSelect.multiple = true;
    }
  };
  
  /**
   * グラフ生成ボタンハンドラ
   */
  const handleGenerateChart = () => {
    if (selectedTableIndex === -1) return;
    
    const table = currentTables[selectedTableIndex];
    
    // 選択された軸情報を取得
    const xAxis = Number(xAxisSelect.value);
    const yAxis = Array.from(yAxisSelect.selectedOptions).map(opt => Number(opt.value));
    
    // グラフ設定
    const config = {
      chartType: chartTypeSelect.value,
      xAxis: xAxis,
      yAxis: yAxis.length > 0 ? yAxis : [1], // デフォルト値
      tableName: table.name
    };
    
    // グラフ生成
    ChartGenerator.generateChart(table.data, config);
  };
  
  /**
   * ヘルプモーダル表示
   */
  const showHelpModal = () => {
    const helpModal = new bootstrap.Modal(document.getElementById('help-modal'));
    helpModal.show();
  };
  
  // パブリックAPI
  return {
    init,
    onTablesDetected
  };
})();

// DOMコンテンツ読み込み完了時に初期化
document.addEventListener('DOMContentLoaded', () => {
  Main.init();
});
