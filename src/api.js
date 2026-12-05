/* Ulist - Chrome API shim + i18n */
(function (g) {
  const api = g.chrome;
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
      relogin: 'Cần đăng nhập lại Google. Bấm Kết nối.', access_denied: 'Google từ chối quyền truy cập. Nếu ứng dụng đang ở chế độ Testing, tài khoản này phải nằm trong danh sách test.',
      upd: 'Cập nhật', upd_current: 'Đang dùng', upd_latest: 'Bản mới nhất', upd_new: 'có bản mới', upd_check: 'Kiểm tra', upd_install: 'Cập nhật ngay', upd_open: 'Mở trang cập nhật',
      upd_intro: 'Ulist lấy bản mới từ GitHub. Chrome không tự cập nhật extension cài thủ công, nên Ulist ghi đè trực tiếp lên thư mục đang dùng rồi tải lại.',
      upd_folder_hint: 'Lần đầu, chọn đúng thư mục chứa extension (thư mục có manifest.json). Hãy để extension trong thư mục riêng, không đặt thẳng trong Downloads hay thư mục Home.',
      upd_pick: 'Chọn thư mục chứa extension Ulist…', upd_wrong: 'Thư mục này không phải thư mục Ulist (không thấy manifest.json của Ulist).', upd_download: 'Đang tải bản mới…', upd_write: 'Đang ghi tệp…', upd_done: 'Xong. Đang tải lại extension…', upd_cancel: 'Đã huỷ.', upd_checking: 'Đang kiểm tra…',
      upd_manual_title: 'Cập nhật thủ công', upd_manual_why: 'Trình duyệt này không cho Ulist ghi trực tiếp vào thư mục extension.',
      upd_brave: 'Brave tắt tính năng này; bật brave://flags/#file-system-access-api rồi khởi động lại Brave nếu muốn cập nhật bằng một lần bấm.',
      upd_m1: 'Tải file zip bên dưới.', upd_m2: 'Giải nén đè lên thư mục đang nạp extension (chọn ghi đè tất cả).', upd_m3: 'Bấm "Tải lại extension".',
      upd_dl: 'Tải zip', upd_reload: 'Tải lại extension',
      yt_account: 'Tài khoản YouTube', yt_loading: 'Đang tải playlist từ YouTube…', yt_login: 'Đăng nhập YouTube để xem playlist của tài khoản.', yt_fail: 'Không tải được playlist YouTube', yt_none: 'Tài khoản chưa có playlist.', yt_liked: 'Video đã thích', yt_wl: 'Xem sau', yt_open: 'Mở trên YouTube', yt_refresh: 'Tải lại',
      ui_h: 'Giao diện', transp: 'Độ trong suốt', tab_home: 'Trang chủ', home_rand: 'ngẫu nhiên', home_title: 'Khám phá ngẫu nhiên', home_all: 'Tất cả', reshuffle: 'Xáo lại', home_empty: 'Chưa có video. Mở một video rồi bấm +Ulist để thêm vào playlist, hoặc mở một playlist YouTube trong tab Playlist.',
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
      relogin: 'Google sign-in needed again. Press Connect.', access_denied: 'Google denied access. If the app is in Testing mode, this account must be on the test-user list.',
      upd: 'Update', upd_current: 'Installed', upd_latest: 'Latest', upd_new: 'new version', upd_check: 'Check', upd_install: 'Update now', upd_open: 'Open update page',
      upd_intro: 'Ulist gets new versions from GitHub. Chrome cannot auto-update a manually installed extension, so Ulist overwrites its own folder and reloads.',
      upd_folder_hint: 'The first time, pick the folder that holds the extension (the one with manifest.json). Keep it in a folder of its own, not directly in Downloads or Home.',
      upd_pick: 'Pick the folder that holds the Ulist extension…', upd_wrong: 'This is not the Ulist folder (no Ulist manifest.json found).', upd_download: 'Downloading the new version…', upd_write: 'Writing files…', upd_done: 'Done. Reloading the extension…', upd_cancel: 'Cancelled.', upd_checking: 'Checking…',
      upd_manual_title: 'Manual update', upd_manual_why: 'This browser does not let Ulist write into the extension folder directly.',
      upd_brave: 'Brave disables this feature; enable brave://flags/#file-system-access-api and restart Brave for one-click updates.',
      upd_m1: 'Download the zip below.', upd_m2: 'Unzip it over the folder the extension is loaded from (overwrite all).', upd_m3: 'Press "Reload extension".',
      upd_dl: 'Download zip', upd_reload: 'Reload extension',
      yt_account: 'YouTube account', yt_loading: 'Loading playlists from YouTube…', yt_login: 'Sign in to YouTube to see your account playlists.', yt_fail: 'Could not load YouTube playlists', yt_none: 'This account has no playlists.', yt_liked: 'Liked videos', yt_wl: 'Watch later', yt_open: 'Open on YouTube', yt_refresh: 'Reload',
      ui_h: 'Appearance', transp: 'Transparency', tab_home: 'Home', home_rand: 'random', home_title: 'Random picks', home_all: 'All', reshuffle: 'Reshuffle', home_empty: 'No videos yet. Open a video and press +Ulist to add it to a playlist, or open a YouTube playlist in the Playlists tab.',
      err: 'Error', lyric_src: 'Source', created: 'Created', hint_float: 'Open a floating window that stays on screen',
    },
  };
  U.lang = 'vi';
  U.t = (k) => (D[U.lang] && D[U.lang][k]) || D.vi[k] || k;
})(typeof globalThis !== 'undefined' ? globalThis : self);
