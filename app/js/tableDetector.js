/**
 * tableDetector.js
 * Excelファイル内の表を検出するモジュール
 */

const TableDetector = (() => {
  // プライベート変数
  const MIN_TABLE_SIZE = 2; // 少なくとも2行ないと表とは見なさない
  
  /**
   * ワークブック内のすべての表を検出
   * @param {Object} workbook - SheetJSのワークブックオブジェクト
   * @returns {Array} 検出された表の配列
   */
  const detectTables = (workbook) => {
    const tables = [];
    let tableIndex = 0;
    
    // 各シートを処理
    workbook.SheetNames.forEach((sheetName) => {
      const sheet = workbook.Sheets[sheetName];
      
      // シートを2次元配列に変換
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
      
      // 空の行や列を除外した実データの範囲を特定
      const { startRow, endRow, startCol, endCol } = findDataRange(data);
      
      // 有効なデータがある場合
      if (startRow <= endRow && startCol <= endCol) {
        // 連続したデータブロック（表）を検出
        const blocks = findDataBlocks(data, startRow, endRow, startCol, endCol);
        
        blocks.forEach((block) => {
          // 各ブロックから表データを抽出
          const tableData = extractTableData(data, block);
          
          // 最低限の大きさがあれば表として追加
          if (isValidTable(tableData)) {
            tableIndex++;
            tables.push({
              id: `table_${tableIndex}`,
              sheetName: sheetName,
              name: generateTableName(sheetName, tableIndex),
              data: tableData,
              range: block,
              headerRow: detectHeaderRow(tableData)
            });
          }
        });
      }
    });
    
    return tables;
  };
  
  /**
   * データ範囲の境界を検出
   */
  const findDataRange = (data) => {
    let startRow = -1, endRow = -1;
    let startCol = Number.MAX_SAFE_INTEGER;
    let endCol = -1;
    
    // 各行を調査
    for (let rowIndex = 0; rowIndex < data.length; rowIndex++) {
      const row = data[rowIndex];
      if (!row) continue;
      
      // 空でないセルを探す
      let hasContent = false;
      let firstCol = -1, lastCol = -1;
      
      for (let colIndex = 0; colIndex < row.length; colIndex++) {
        const cell = row[colIndex];
        if (cell !== null && cell !== '') {
          hasContent = true;
          if (firstCol === -1) firstCol = colIndex;
          lastCol = colIndex;
        }
      }
      
      // 内容のある行を記録
      if (hasContent) {
        if (startRow === -1) startRow = rowIndex;
        endRow = rowIndex;
        startCol = Math.min(startCol, firstCol);
        endCol = Math.max(endCol, lastCol);
      }
    }
    
    // startColがまだ初期値なら、データがなかった
    if (startCol === Number.MAX_SAFE_INTEGER) {
      startCol = 0;
    }
    
    return { startRow, endRow, startCol, endCol };
  };
  
  /**
   * データブロック（空行・空列で区切られた領域）を検出
   */
  const findDataBlocks = (data, startRow, endRow, startCol, endCol) => {
    // 高度な表検出アルゴリズム - 実装済み
    const blocks = [];
    let currentBlockStart = startRow;
    
    // 空行かどうかをチェックする関数
    const isEmptyRow = (row, startCol, endCol) => {
      if (!row) return true;
      
      for (let i = startCol; i <= endCol; i++) {
        if (row[i] !== null && row[i] !== undefined && row[i] !== '') {
          return false;
        }
      }
      return true;
    };
    
    // 表のヘッダーっぽい行を検出（フォーマット特徴などから判断）
    const isHeaderLikeRow = (row, startCol, endCol) => {
      if (!row) return false;
      let headerScore = 0;
      
      // 文字列セルが多い場合はヘッダーの可能性が高い
      let stringCellCount = 0;
      for (let i = startCol; i <= endCol; i++) {
        const cell = row[i];
        if (cell !== null && cell !== undefined && cell !== '') {
          if (typeof cell === 'string' && isNaN(Number(cell))) {
            stringCellCount++;
          }
        }
      }
      
      if (stringCellCount > (endCol - startCol) / 2) {
        headerScore += 2;
      }
      
      return headerScore >= 2;
    };
    
    // 表の境界を検出するためのスキャン
    let inTable = false;
    let emptyRowCount = 0;
    
    for (let i = startRow; i <= endRow + 1; i++) {
      const isEndOfData = i === endRow + 1;
      const isEmpty = !isEndOfData && isEmptyRow(data[i], startCol, endCol);
      const isHeader = !isEmpty && isHeaderLikeRow(data[i], startCol, endCol);
      
      if (isEmpty) {
        emptyRowCount++;
        
        // 複数の空行が続く、または既に表の中にいる場合は表の終わりとみなす可能性がある
        if (inTable && emptyRowCount >= 2) {
          if (i - 1 - currentBlockStart >= MIN_TABLE_SIZE) {
            blocks.push({
              startRow: currentBlockStart,
              endRow: i - 1 - emptyRowCount,
              startCol,
              endCol
            });
          }
          inTable = false;
        }
      } else {
        // 非空行を見つけた
        emptyRowCount = 0;
        
        // 新しい表の始まりとみなす
        if (!inTable) {
          currentBlockStart = isHeader ? i : i - 1; // ヘッダーと見なされる行の場合は現在の行から、そうでなければ前の行から
          currentBlockStart = Math.max(startRow, currentBlockStart); // 範囲外にならないようにする
          inTable = true;
        }
        
        // データ領域の終わり
        if (isEndOfData && inTable) {
          if (i - currentBlockStart >= MIN_TABLE_SIZE) {
            blocks.push({
              startRow: currentBlockStart,
              endRow: i - 1,
              startCol,
              endCol
            });
          }
        }
      }
    }
    
    // ブロックが見つからなかった場合はシンプルに全体を1つの表として扱う
    if (blocks.length === 0) {
      blocks.push({
        startRow,
        endRow,
        startCol,
        endCol
      });
    }
    
    return blocks;
  };
  
  /**
   * 指定された範囲からテーブルデータを抽出
   */
  const extractTableData = (data, range) => {
    const { startRow, endRow, startCol, endCol } = range;
    const tableData = [];
    
    for (let i = startRow; i <= endRow; i++) {
      const row = data[i] || [];
      const newRow = [];
      
      for (let j = startCol; j <= endCol; j++) {
        newRow.push(row[j] !== undefined ? row[j] : null);
      }
      
      tableData.push(newRow);
    }
    
    return tableData;
  };
  
  /**
   * 表が有効かどうかを検証
   */
  const isValidTable = (tableData) => {
    // 最低2行あり、かつ少なくとも1つのセルにデータがある
    return tableData.length >= MIN_TABLE_SIZE && 
           tableData.some(row => row.some(cell => cell !== null));
  };
  
  /**
   * ヘッダー行を検出
   */
  const detectHeaderRow = (tableData) => {
    if (!tableData || tableData.length <= 1) {
      return 0;
    }
    
    // 各行のヘッダースコアを計算
    const scores = tableData.slice(0, Math.min(5, tableData.length)).map((row, rowIndex) => {
      let score = 0;
      
      // 最初の数行がヘッダーである可能性が高い
      score += Math.max(0, 3 - rowIndex);
      
      // 文字列の割合が高いとヘッダーの可能性が高い
      const stringCellCount = row.filter(cell => 
        cell !== null && 
        typeof cell === 'string' && 
        isNaN(Number(cell))
      ).length;
      
      if (stringCellCount > row.length / 2) {
        score += 2;
      }
      
      // データ型の分布: ヘッダーの次の行はデータタイプが揃いやすい
      if (rowIndex < tableData.length - 1) {
        const nextRow = tableData[rowIndex + 1];
        const numericCount = nextRow.filter(cell => 
          cell !== null && 
          (typeof cell === 'number' || !isNaN(Number(cell)))
        ).length;
        
        if (numericCount > nextRow.length / 2) {
          score += 1;
        }
      }
      
      // 特定のキーワードを含む（「時間」「温度」など）
      const headerKeywords = ['時間', '日付', '温度', '圧力', '番号', 'id', 'name', '名前', '値'];
      const containsKeywords = row.some(cell => {
        if (cell !== null && typeof cell === 'string') {
          const lowerCell = cell.toLowerCase();
          return headerKeywords.some(keyword => lowerCell.includes(keyword));
        }
        return false;
      });
      
      if (containsKeywords) {
        score += 1;
      }
      
      return {
        rowIndex,
        score
      };
    });
    
    // スコアが最も高い行を返す
    const bestHeader = scores.reduce((best, current) => 
      current.score > best.score ? current : best, 
      { rowIndex: 0, score: 0 }
    );
    
    return bestHeader.rowIndex;
  };
  
  /**
   * 表の名前を生成
   */
  const generateTableName = (sheetName, index) => {
    return `${sheetName} - 表${index}`;
  };
  
  // パブリックAPI
  return {
    detectTables
  };
})();
