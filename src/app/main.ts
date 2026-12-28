import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/400-italic.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/phudu/600.css';
import '@fontsource/phudu/700.css';
import '@fontsource/phudu/800.css';
import '../ui/style.css';
import { Game } from './game.ts';

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const root = document.querySelector<HTMLElement>('#ui')!;
const game = new Game(canvas, root, `${import.meta.env.BASE_URL}models/`);

try {
  await game.start();
  if (__E2E__) {
    const { installHook } = await import('../testing/hook.ts');
    installHook(game);
  }
} catch (err) {
  console.error(err);
  const gl = document.createElement('canvas').getContext('webgl2');
  game.ui.error('Không mở được game', gl ? 'Có lỗi khi tải dữ liệu. Kiểm tra mạng rồi thử lại.' : 'Trình duyệt chưa bật WebGL 2. Hãy bật tăng tốc phần cứng hoặc dùng trình duyệt khác.');
}
