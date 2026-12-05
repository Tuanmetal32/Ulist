/* Ulist - cross-browser API shim + i18n */
(function (g) {
  const api = g.browser && g.browser.runtime && g.browser.runtime.id ? g.browser : g.chrome;
  g.UAPI = api;
  const U = (g.U = g.U || {});

  U.send = async (m) => {
    try { return await api.runtime.sendMessage(m); }
    catch (e) { return { error: String((e && e.message) || e) }; }
  };

  const D = {
    vi: {
      tab_pl: 'Playlist', tab_ch: 'Kênh', tab_set: 'Cài đặt',
      new_pl: 'Playlist mới', add: 'Thêm', recent: 'Gần đây',
      videos: 'video', play: 'Phát', open_ch: 'Mở kênh',
      s_shuf: 'Xáo', s_date: 'Ngày', s_views: 'Lượt xem', s_stars: 'Sao',
      views: 'lượt xem', rename: 'Đổi tên', del: 'Xoá', del_ok: 'Bấm lần nữa để xoá',
      empty_pl: 'Chưa có playlist. Tạo playlist đầu tiên ở khung phía trên.',
      empty_list: 'Playlist trống. Mở một video rồi bấm +Ulist.',
      empty_ch: 'Chưa có kênh. Dán đường dẫn, @handle hoặc ID kênh.',
      empty_feed: 'Kênh chưa có video nào.',
      pick: 'Chọn một mục ở bên trái.',
      ch_ph: 'URL, @handle hoặc ID kênh', loading: 'Đang tải…',
      remove: 'Bỏ khỏi playlist', more: 'Hiện thêm',
      save_to: 'Lưu vào Ulist', rating: 'Đánh giá', channel: 'Kênh',
      add_this_ch: 'Thêm kênh này', ch_added: 'Đã thêm kênh', ch_remove: 'Bỏ kênh',
      lyric: 'Lyric', float: 'Cửa sổ nổi', close: 'Đóng',
      lang: 'Ngôn ngữ', sync: 'Đồng bộ Google Drive',
      sync_help: 'Đăng nhập bằng tài khoản Google như bình thường. Ulist chỉ truy cập các tệp do chính nó tạo.', advanced: 'Nâng cao', no_client: 'Bản này chưa được cấu hình Google Client ID. Xem README (dành cho nhà phát triển).',
      client_id: 'OAuth Client ID', redirect: 'Redirect URI',
      connect: 'Kết nối', disconnect: 'Ngắt kết nối', connected: 'Đã kết nối', not_connected: 'Chưa kết nối',
      folder: 'Thư mục đồng bộ', choose_folder: 'Chọn thư mục', use_folder: 'Dùng thư mục này',
      new_folder: 'Thư mục mới', root: 'Drive của tôi', auto: 'Tự động đồng bộ hai chiều',
      sync_now: 'Đồng bộ ngay', last: 'Lần cuối', never: 'Chưa lần nào', syncing: 'Đang đồng bộ…',
      backup: 'Sao lưu', export: 'Xuất JSON', import: 'Nhập JSON', imported: 'Đã nhập và gộp dữ liệu',
      save: 'Lưu', copy: 'Sao chép', copied: 'Đã chép', no_folders: 'Không có thư mục con',
      err: 'Lỗi', lyric_src: 'Nguồn', created: 'Đã tạo', hint_float: 'Mở cửa sổ nổi luôn hiện trên màn hình',
    },
    en: {
      tab_pl: 'Playlists', tab_ch: 'Channels', tab_set: 'Settings',
      new_pl: 'New playlist', add: 'Add', recent: 'Recent',
      videos: 'videos', play: 'Play', open_ch: 'Open channel',
      s_shuf: 'Shuffle', s_date: 'Date', s_views: 'Views', s_stars: 'Stars',
      views: 'views', rename: 'Rename', del: 'Delete', del_ok: 'Click again to delete',
      empty_pl: 'No playlists yet. Create your first one above.',
      empty_list: 'Empty playlist. Open a video and press +Ulist.',
      empty_ch: 'No channels yet. Paste a URL, @handle or channel ID.',
      empty_feed: 'This channel has no videos.',
      pick: 'Pick an item on the left.',
      ch_ph: 'URL, @handle or channel ID', loading: 'Loading…',
      remove: 'Remove from playlist', more: 'Show more',
      save_to: 'Save to Ulist', rating: 'Rating', channel: 'Channel',
      add_this_ch: 'Add this channel', ch_added: 'Channel added', ch_remove: 'Remove channel',
      lyric: 'Lyrics', float: 'Float window', close: 'Close',
      lang: 'Language', sync: 'Google Drive sync',
      sync_help: 'Sign in with your Google account as usual. Ulist only accesses files it creates itself.', advanced: 'Advanced', no_client: 'This build has no Google client ID configured. See the README (for developers).',
      client_id: 'OAuth Client ID', redirect: 'Redirect URI',
      connect: 'Connect', disconnect: 'Disconnect', connected: 'Connected', not_connected: 'Not connected',
      folder: 'Sync folder', choose_folder: 'Choose folder', use_folder: 'Use this folder',
      new_folder: 'New folder', root: 'My Drive', auto: 'Automatic two-way sync',
      sync_now: 'Sync now', last: 'Last sync', never: 'Never', syncing: 'Syncing…',
      backup: 'Backup', export: 'Export JSON', import: 'Import JSON', imported: 'Imported and merged',
      save: 'Save', copy: 'Copy', copied: 'Copied', no_folders: 'No subfolders',
      err: 'Error', lyric_src: 'Source', created: 'Created', hint_float: 'Open a floating window that stays on screen',
    },
  };
  U.lang = 'vi';
  U.t = (k) => (D[U.lang] && D[U.lang][k]) || D.vi[k] || k;
})(typeof globalThis !== 'undefined' ? globalThis : self);
