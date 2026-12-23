import { forward } from './lib/links';
import { mount } from './mount';
import { Home } from './pages/home';

const moved = forward(location.hash);

if (moved === null) {
  mount(<Home />);
} else {
  location.replace(moved);
}
