/**
 * fileHandler.js
 * ファイルのアップロードと初期処理を担当するモジュール
 */

const FileHandler = (() => {
  // プライベート変数
  let currentFile = null;
  
  // DOM要素
  const fileInput = document.getElementById('file-input');
  const uploadBtn = document.getElementById('upload-btn');
  const browseBtn = document.getElementById('browse-btn');
  const dropzone = document.getElementById('dropzone');
  const uploadArea = document.getElementById('upload-area');
  const progressOverlay = document.getElementById('progress-overlay');
  const progressBar = document.getElementById('progress-bar');
  const progressMessage = document.getElementById('progress-message');
  
  // ファイル処理の初期化
  const init = () => {
    // ファイル選択ダイアログ
    uploadBtn.addEventListener('click', () => fileInput.click());
    browseBtn.addEventListener('click', () => fileInput.click());
    
    // ファイル選択イベント
    fileInput.addEventListener('change', handleFileSelect);
    
    // ドラッグ&ドロップ
    dropzone.addEventListener('dragover', handleDragOver);
    dropzone.addEventListener('dragleave', handleDragLeave);
    dropzone.addEventListener('drop', handleDrop);
  };
  
  // ファイル選択ハンドラ
  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file) {
      processFile(file);
    }
  };
  
  // ドラッグ&ドロップハンドラ
  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.add('drag-over');
  };
  
  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.remove('drag-over');
  };
  
  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.remove('drag-over');
    
    const file = event.dataTransfer.files[0];
    if (file) {
      processFile(file);
    }
  };
  
  // ファイル処理
  const processFile = (file) => {
    // ファイルタイプの検証
    if (!isValidExcelFile(file)) {
      alert('サポートしているファイル形式は.xlsxと.xlsのみです。');
      return;
    }
    
    // ファイルサイズの検証
    if (file.size > 20 * 1024 * 1024) { // 20MB
      alert('ファイルサイズは20MB以下である必要があります。');
      return;
    }
    
    currentFile = file;
    showProgress('ファイルを読み込んでいます...', 10);
    
    // ファイルをArrayBufferとして読み込む
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        showProgress('Excelファイルを解析中...', 30);
        const data = new Uint8Array(e.target.result);
        // SheetJSを使用してExcelファイルを解析
        const workbook = XLSX.read(data, { type: 'array' });
        
        showProgress('表を検出中...', 60);
        // TableDetectorにデータを渡して表を検出
        const tables = TableDetector.detectTables(workbook);
        
        showProgress('検出完了', 100);
        setTimeout(() => {
          hideProgress();
          if (tables.length > 0) {
            // 表が検出されたら表示を切り替える
            uploadArea.style.display = 'none';
            // メインモジュールに通知
            Main.onTablesDetected(tables, workbook);
          } else {
            alert('有効な表が検出されませんでした。別のExcelファイルをお試しください。');
          }
        }, 500);
      } catch (error) {
        hideProgress();
        console.error('ファイル処理エラー:', error);
        alert(`ファイル処理中にエラーが発生しました: ${error.message}`);
      }
    };
    
    reader.onerror = () => {
      hideProgress();
      alert('ファイルの読み込み中にエラーが発生しました。');
    };
    
    reader.readAsArrayBuffer(file);
  };
  
  // Excelファイルの検証
  const isValidExcelFile = (file) => {
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    const filename = file.name.toLowerCase();
    
    return validTypes.includes(file.type) || 
           filename.endsWith('.xlsx') || 
           filename.endsWith('.xls');
  };
  
  // 進捗表示
  const showProgress = (message, percent) => {
    progressOverlay.style.display = 'flex';
    progressMessage.textContent = message;
    progressBar.style.width = `${percent}%`;
  };
  
  const hideProgress = () => {
    progressOverlay.style.display = 'none';
  };
  
  // パブリックAPI
  return {
    init,
    showProgress,
    hideProgress,
    getCurrentFile: () => currentFile
  };
})();
