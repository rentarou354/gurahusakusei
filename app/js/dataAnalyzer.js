/**
 * dataAnalyzer.js
 * 表データを分析し、適切な軸や表現方法を推測するモジュール
 */

const DataAnalyzer = (() => {
  // 時間関連キーワード（横軸候補）
  const timeKeywords = [
    '時間', '分', '秒', 'time', 'date', '日付', '日時', '年', '月', '日', '期間',
    'hour', 'minute', 'second', 'day', 'month', 'year'
  ];
  
  // 一般的な測定量キーワード（縦軸候補）
  const measurementKeywords = [
    '温度', '湿度', '圧力', '濃度', '電圧', '電流', '抵抗', '重量', '質量', '長さ',
    '速度', '加速度', 'ph', '体積', '面積', '密度', '強度', '硬度',
    'temperature', 'pressure', 'voltage', 'current', 'resistance', 'weight', 'mass',
    'length', 'speed', 'acceleration', 'volume', 'area', 'density'
  ];
  
  /**
   * 表データからグラフ表示に適した軸情報を推測
   * @param {Array} tableData - 2次元配列のテーブルデータ
   * @param {Number} headerRow - ヘッダー行のインデックス
   * @returns {Object} 軸情報とグラフタイプの推奨
   */
  const analyzeData = (tableData, headerRow = 0) => {
    // ヘッダーがない場合
    if (tableData.length <= headerRow) {
      return getDefaultAnalysis(tableData);
    }

    const headers = tableData[headerRow];
    const dataRows = tableData.slice(headerRow + 1);
    
    // 各列のデータタイプを判定
    const columnTypes = determineColumnTypes(dataRows);
    
    // 横軸候補
    const xAxisCandidates = findXAxisCandidates(headers, columnTypes);
    
    // 縦軸候補
    const yAxisCandidates = findYAxisCandidates(headers, columnTypes, xAxisCandidates);
    
    // 推奨グラフタイプ
    const chartType = recommendChartType(xAxisCandidates, yAxisCandidates, dataRows);
    
    return {
      xAxis: xAxisCandidates.length > 0 ? xAxisCandidates[0] : 0,
      yAxis: yAxisCandidates.length > 0 ? [yAxisCandidates[0]] : [1],
      xAxisCandidates,
      yAxisCandidates,
      chartType
    };
  };

  /**
   * 各列のデータタイプを判定
   */
  const determineColumnTypes = (dataRows) => {
    if (dataRows.length === 0) return [];
    
    const columnCount = dataRows[0].length;
    const types = Array(columnCount).fill('unknown');
    
    // 各列ごとにサンプルデータを収集
    for (let col = 0; col < columnCount; col++) {
      let hasNumbers = false;
      let hasDates = false;
      let hasStrings = false;
      let nonNullValues = 0;
      
      // 最大10行までサンプリング
      const samplingLimit = Math.min(dataRows.length, 10);
      
      for (let row = 0; row < samplingLimit; row++) {
        const value = dataRows[row][col];
        if (value === null || value === '') continue;
        
        nonNullValues++;
        
        // 数値判定
        if (typeof value === 'number' || !isNaN(Number(value))) {
          hasNumbers = true;
        } 
        // 日付判定（簡易）
        else if (
          typeof value === 'string' && 
          (value.includes('/') || value.includes('-') || value.includes(':'))
        ) {
          const dateValue = new Date(value);
          if (!isNaN(dateValue.getTime())) {
            hasDates = true;
          } else {
            hasStrings = true;
          }
        } 
        // その他は文字列
        else {
          hasStrings = true;
        }
      }
      
      // タイプ判定
      if (nonNullValues > 0) {
        if (hasDates && !hasStrings) {
          types[col] = 'date';
        } else if (hasNumbers && !hasStrings) {
          types[col] = 'number';
        } else {
          types[col] = 'string';
        }
      }
    }
    
    return types;
  };

  /**
   * 横軸候補を見つける
   */
  const findXAxisCandidates = (headers, columnTypes) => {
    const candidates = [];
    
    // 優先順位：
    // 1. 日付/時間タイプの列
    // 2. 「時間」「日付」などのキーワードを含むヘッダー
    // 3. 順序列（1, 2, 3...）
    // 4. デフォルト：最初の列
    
    // 日付タイプ
    for (let i = 0; i < columnTypes.length; i++) {
      if (columnTypes[i] === 'date') {
        candidates.push(i);
      }
    }
    
    // 時間関連キーワード
    for (let i = 0; i < headers.length; i++) {
      const header = String(headers[i]).toLowerCase();
      if (timeKeywords.some(keyword => header.includes(keyword))) {
        if (!candidates.includes(i)) {
          candidates.push(i);
        }
      }
    }
    
    // 順序列（連続した数値の最初の列）
    if (candidates.length === 0) {
      for (let i = 0; i < columnTypes.length; i++) {
        if (columnTypes[i] === 'number' && isSequentialColumn(i)) {
          candidates.push(i);
          break;
        }
      }
    }
    
    // それでも候補がなければ最初の列
    if (candidates.length === 0 && headers.length > 0) {
      candidates.push(0);
    }
    
    return candidates;
  };
  
  /**
   * 縦軸候補を見つける
   */
  const findYAxisCandidates = (headers, columnTypes, xAxisCandidates) => {
    const candidates = [];
    
    // 測定値関連キーワード
    for (let i = 0; i < headers.length; i++) {
      // 横軸候補は除外
      if (xAxisCandidates.includes(i)) continue;
      
      const header = String(headers[i]).toLowerCase();
      if (measurementKeywords.some(keyword => header.includes(keyword))) {
        candidates.push(i);
      }
    }
    
    // 数値型の列（横軸候補を除く）
    for (let i = 0; i < columnTypes.length; i++) {
      if (xAxisCandidates.includes(i)) continue;
      
      if (columnTypes[i] === 'number') {
        if (!candidates.includes(i)) {
          candidates.push(i);
        }
      }
    }
    
    // それでも候補がなければ、横軸以外の最初の列
    if (candidates.length === 0) {
      for (let i = 0; i < headers.length; i++) {
        if (!xAxisCandidates.includes(i)) {
          candidates.push(i);
          break;
        }
      }
    }
    
    return candidates;
  };
  
  /**
   * グラフタイプを推奨
   */
  const recommendChartType = (xAxisCandidates, yAxisCandidates, dataRows) => {
    // データがなければデフォルト
    if (dataRows.length === 0 || xAxisCandidates.length === 0 || yAxisCandidates.length === 0) {
      return 'line';
    }
    
    const xIndex = xAxisCandidates[0];
    const yIndex = yAxisCandidates[0];
    
    // xが日付/時間 → 折れ線グラフ
    if (isDateOrTimeColumn(xIndex, dataRows)) {
      return 'line';
    }
    
    // xが文字列カテゴリ → 棒グラフ
    if (isCategoryColumn(xIndex, dataRows)) {
      return 'bar';
    }
    
    // データポイント数が少ない → 散布図
    if (dataRows.length < 10) {
      return 'scatter';
    }
    
    // デフォルト
    return 'line';
  };
  
  /**
   * 列が時系列かどうかを判定
   */
  const isDateOrTimeColumn = (columnIndex, dataRows) => {
    // 簡易実装
    // サンプルデータを調べて日付/時間っぽいか確認
    const sampleSize = Math.min(5, dataRows.length);
    
    for (let i = 0; i < sampleSize; i++) {
      const value = dataRows[i][columnIndex];
      if (value === null) continue;
      
      // 日付っぽい文字列
      if (typeof value === 'string' && 
          (value.includes('/') || value.includes('-') || value.includes(':'))) {
        return true;
      }
    }
    
    return false;
  };
  
  /**
   * 列がカテゴリ列かどうかを判定
   */
  const isCategoryColumn = (columnIndex, dataRows) => {
    // 文字列が主体の列はカテゴリとみなす
    let stringCount = 0;
    let numberCount = 0;
    
    const sampleSize = Math.min(5, dataRows.length);
    
    for (let i = 0; i < sampleSize; i++) {
      const value = dataRows[i][columnIndex];
      if (value === null) continue;
      
      if (typeof value === 'string' && isNaN(Number(value))) {
        stringCount++;
      } else if (typeof value === 'number' || !isNaN(Number(value))) {
        numberCount++;
      }
    }
    
    return stringCount > numberCount;
  };
  
  /**
   * 列が連続値かどうかを判定（1,2,3,...など）
   */
  const isSequentialColumn = (columnIndex) => {
    // 実装省略
    return false;
  };
  
  /**
   * ヘッダーが無い場合のデフォルト分析
   */
  const getDefaultAnalysis = (tableData) => {
    return {
      xAxis: 0,
      yAxis: [1],
      xAxisCandidates: [0],
      yAxisCandidates: tableData[0] && tableData[0].length > 1 ? [1] : [],
      chartType: 'line'
    };
  };
  
  /**
   * データ値から単位を抽出
   */
  const extractUnit = (headerText) => {
    if (!headerText || typeof headerText !== 'string') return '';
    
    // [単位] または (単位) のパターンを検出
    const unitMatch = headerText.match(/\[(.+?)\]|\((.+?)\)/);
    if (unitMatch) {
      return unitMatch[1] || unitMatch[2] || '';
    }
    
    return '';
  };
  
  // パブリックAPI
  return {
    analyzeData,
    extractUnit
  };
})();
