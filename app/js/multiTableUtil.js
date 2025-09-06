/**
 * 複数テーブル用のグラフオプションをセットアップ
 */
const setupMultiTableGraphOptions = (tables) => {
  // 共通のカラムを探す
  const commonColumns = findCommonColumns(tables);
  
  // X軸選択リストをクリア
  xAxisSelect.innerHTML = '';
  
  // 共通カラムをX軸選択肢に追加
  commonColumns.forEach((column, index) => {
    const option = document.createElement('option');
    option.value = column;
    option.textContent = column;
    // 最初の数値列をデフォルトで選択
    if (index === 0) {
      option.selected = true;
    }
    xAxisSelect.appendChild(option);
  });
  
  // Y軸選択リストをクリア
  yAxisSelect.innerHTML = '';
  
  // 各テーブルの数値列をY軸選択肢に追加
  tables.forEach((table, tableIndex) => {
    const group = document.createElement('optgroup');
    group.label = table.name;
    
    // 数値カラムを取得
    const numericColumns = getNumericColumns(table.data);
    
    numericColumns.forEach(column => {
      const option = document.createElement('option');
      option.value = `${tableIndex}:${column}`;
      option.textContent = column;
      group.appendChild(option);
    });
    
    yAxisSelect.appendChild(group);
  });
  
  // チャートタイプの選択肢を更新
  updateChartTypeOptions(tables.length > 1);
};

/**
 * 複数のテーブル間で共通のカラム名を見つける
 */
const findCommonColumns = (tables) => {
  if (tables.length === 0) return [];
  
  // 最初のテーブルのカラムをベースにする
  const baseColumns = Object.keys(tables[0].data[0] || {});
  
  // 他のすべてのテーブルと共通するカラムだけをフィルタリング
  return baseColumns.filter(column => {
    return tables.every(table => {
      if (table.data.length === 0) return false;
      return table.data[0].hasOwnProperty(column);
    });
  });
};

/**
 * テーブルデータから数値カラムを取得
 */
const getNumericColumns = (data) => {
  if (data.length === 0) return [];
  
  const columns = Object.keys(data[0] || {});
  return columns.filter(column => {
    // 少なくとも1つの行で数値データがあるかチェック
    return data.some(row => {
      const value = row[column];
      return value !== null && value !== undefined && !isNaN(parseFloat(value));
    });
  });
};

/**
 * チャートタイプの選択肢を更新
 */
const updateChartTypeOptions = (isMultiTable) => {
  chartTypeSelect.innerHTML = '';
  
  const chartTypes = [
    { value: 'line', text: '折れ線グラフ' },
    { value: 'bar', text: '棒グラフ' }
  ];
  
  // 複数表の場合は特定のチャートタイプのみ許可
  if (!isMultiTable) {
    chartTypes.push({ value: 'pie', text: '円グラフ' });
    chartTypes.push({ value: 'scatter', text: '散布図' });
  }
  
  chartTypes.forEach(type => {
    const option = document.createElement('option');
    option.value = type.value;
    option.textContent = type.text;
    chartTypeSelect.appendChild(option);
  });
};
