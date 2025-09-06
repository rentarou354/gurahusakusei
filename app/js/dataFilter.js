/**
 * dataFilter.js
 * データフィルタリング機能を提供するモジュール
 */

const DataFilter = (() => {
  // プライベート変数
  let filterConditions = [];
  
  /**
   * フィルター条件を設定する
   * @param {Array} conditions - フィルター条件の配列
   */
  const setFilterConditions = (conditions) => {
    filterConditions = [...conditions];
  };
  
  /**
   * フィルター条件を追加する
   * @param {Object} condition - フィルター条件
   * @param {string} condition.column - フィルタリングする列
   * @param {string} condition.operator - 演算子（'=', '!=', '>', '<', '>=', '<=', 'contains', 'startsWith', 'endsWith'）
   * @param {*} condition.value - 比較値
   */
  const addFilterCondition = (condition) => {
    filterConditions.push(condition);
  };
  
  /**
   * フィルター条件を削除する
   * @param {number} index - 削除する条件のインデックス
   */
  const removeFilterCondition = (index) => {
    if (index >= 0 && index < filterConditions.length) {
      filterConditions.splice(index, 1);
    }
  };
  
  /**
   * フィルター条件をクリアする
   */
  const clearFilterConditions = () => {
    filterConditions = [];
  };
  
  /**
   * データをフィルタリングする
   * @param {Array} data - フィルタリングするデータ配列
   * @returns {Array} フィルタリング後のデータ
   */
  const filterData = (data) => {
    if (!data || data.length === 0 || filterConditions.length === 0) {
      return data;
    }
    
    // ヘッダー行を取得
    const headers = data[0];
    
    // ヘッダー行は保持して、データ行のみをフィルタリング
    const dataRows = data.slice(1);
    
    // フィルター条件に基づいてデータをフィルタリング
    const filteredRows = dataRows.filter(row => {
      // すべてのフィルター条件を満たす行のみを返す
      return filterConditions.every(condition => {
        // 列名からインデックスを取得
        let columnIndex;
        if (typeof condition.column === 'number') {
          columnIndex = condition.column;
        } else {
          columnIndex = headers.findIndex(header => header === condition.column);
          // 列が見つからない場合は条件を満たさないとみなす
          if (columnIndex === -1) return false;
        }
        
        // セルの値
        const cellValue = row[columnIndex];
        
        // 条件値
        const conditionValue = condition.value;
        
        // 演算子によって比較方法を変える
        switch (condition.operator) {
          case '=':
            return cellValue == conditionValue;
          case '!=':
            return cellValue != conditionValue;
          case '>':
            return parseFloat(cellValue) > parseFloat(conditionValue);
          case '<':
            return parseFloat(cellValue) < parseFloat(conditionValue);
          case '>=':
            return parseFloat(cellValue) >= parseFloat(conditionValue);
          case '<=':
            return parseFloat(cellValue) <= parseFloat(conditionValue);
          case 'contains':
            return String(cellValue).includes(String(conditionValue));
          case 'startsWith':
            return String(cellValue).startsWith(String(conditionValue));
          case 'endsWith':
            return String(cellValue).endsWith(String(conditionValue));
          default:
            return true; // 不明な演算子の場合は条件を満たすとみなす
        }
      });
    });
    
    // ヘッダー行と結合して返す
    return [headers, ...filteredRows];
  };
  
  /**
   * フィルターUI要素を作成
   * @param {HTMLElement} container - フィルターUIを配置するコンテナ要素
   * @param {Array} headers - データのヘッダー配列
   * @param {Function} onFilterApply - フィルター適用時のコールバック関数
   */
  const createFilterUI = (container, headers, onFilterApply) => {
    // コンテナをクリア
    container.innerHTML = '';
    
    // フィルターUI全体のコンテナ
    const filterContainer = document.createElement('div');
    filterContainer.className = 'filter-container mb-3';
    
    // フィルター条件リスト
    const conditionsList = document.createElement('div');
    conditionsList.className = 'filter-conditions mb-2';
    
    // 条件追加ボタン
    const addButton = document.createElement('button');
    addButton.className = 'btn btn-sm btn-outline-primary';
    addButton.textContent = '条件を追加';
    addButton.onclick = () => {
      addFilterConditionUI(conditionsList, headers, onFilterApply);
    };
    
    // 適用ボタン
    const applyButton = document.createElement('button');
    applyButton.className = 'btn btn-sm btn-primary ms-2';
    applyButton.textContent = 'フィルターを適用';
    applyButton.onclick = () => {
      if (typeof onFilterApply === 'function') {
        onFilterApply(filterConditions);
      }
    };
    
    // クリアボタン
    const clearButton = document.createElement('button');
    clearButton.className = 'btn btn-sm btn-outline-secondary ms-2';
    clearButton.textContent = 'クリア';
    clearButton.onclick = () => {
      clearFilterConditions();
      conditionsList.innerHTML = '';
      if (typeof onFilterApply === 'function') {
        onFilterApply(filterConditions);
      }
    };
    
    // ボタングループ
    const buttonGroup = document.createElement('div');
    buttonGroup.className = 'd-flex align-items-center';
    buttonGroup.appendChild(addButton);
    buttonGroup.appendChild(applyButton);
    buttonGroup.appendChild(clearButton);
    
    // 要素を組み立て
    filterContainer.appendChild(conditionsList);
    filterContainer.appendChild(buttonGroup);
    
    container.appendChild(filterContainer);
  };
  
  /**
   * フィルター条件UIを追加
   * @param {HTMLElement} container - 条件を追加するコンテナ
   * @param {Array} headers - ヘッダー配列
   * @param {Function} onFilterApply - フィルター適用時のコールバック
   */
  const addFilterConditionUI = (container, headers, onFilterApply) => {
    const conditionRow = document.createElement('div');
    conditionRow.className = 'filter-condition-row d-flex align-items-center mb-2';
    
    // 列選択
    const columnSelect = document.createElement('select');
    columnSelect.className = 'form-select form-select-sm me-2';
    
    // ヘッダーからオプションを作成
    headers.forEach((header, index) => {
      const option = document.createElement('option');
      option.value = index;
      option.textContent = header || `列${index+1}`;
      columnSelect.appendChild(option);
    });
    
    // 演算子選択
    const operatorSelect = document.createElement('select');
    operatorSelect.className = 'form-select form-select-sm me-2';
    
    const operators = [
      { value: '=', text: '=' },
      { value: '!=', text: '≠' },
      { value: '>', text: '>' },
      { value: '<', text: '<' },
      { value: '>=', text: '≥' },
      { value: '<=', text: '≤' },
      { value: 'contains', text: '含む' },
      { value: 'startsWith', text: '前方一致' },
      { value: 'endsWith', text: '後方一致' }
    ];
    
    operators.forEach(op => {
      const option = document.createElement('option');
      option.value = op.value;
      option.textContent = op.text;
      operatorSelect.appendChild(option);
    });
    
    // 値入力
    const valueInput = document.createElement('input');
    valueInput.type = 'text';
    valueInput.className = 'form-control form-control-sm me-2';
    valueInput.placeholder = '値';
    
    // 削除ボタン
    const removeButton = document.createElement('button');
    removeButton.className = 'btn btn-sm btn-outline-danger';
    removeButton.innerHTML = '&times;';
    removeButton.onclick = () => {
      // UIから条件行を削除
      container.removeChild(conditionRow);
      
      // 条件配列からも削除（インデックスを特定する必要がある）
      const index = Array.from(container.children).indexOf(conditionRow);
      removeFilterCondition(index);
      
      if (typeof onFilterApply === 'function') {
        onFilterApply(filterConditions);
      }
    };
    
    // 要素を組み立て
    conditionRow.appendChild(columnSelect);
    conditionRow.appendChild(operatorSelect);
    conditionRow.appendChild(valueInput);
    conditionRow.appendChild(removeButton);
    
    container.appendChild(conditionRow);
    
    // 条件を追加
    addFilterCondition({
      column: parseInt(columnSelect.value),
      operator: operatorSelect.value,
      value: valueInput.value
    });
    
    // 入力値が変更されたときに条件も更新
    columnSelect.onchange = updateCondition;
    operatorSelect.onchange = updateCondition;
    valueInput.oninput = updateCondition;
    
    function updateCondition() {
      const index = Array.from(container.children).indexOf(conditionRow);
      if (index !== -1) {
        filterConditions[index] = {
          column: parseInt(columnSelect.value),
          operator: operatorSelect.value,
          value: valueInput.value
        };
      }
    }
  };
  
  // パブリックAPI
  return {
    setFilterConditions,
    addFilterCondition,
    removeFilterCondition,
    clearFilterConditions,
    filterData,
    createFilterUI
  };
})();
