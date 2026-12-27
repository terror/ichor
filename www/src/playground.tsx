import { unpack } from './lib/draft';
import { mount } from './mount';
import { PlaygroundPage } from './pages/playground';

addEventListener('hashchange', () => location.reload());

if (location.hash === '') {
  mount(<PlaygroundPage />);
} else {
  unpack(location.hash)
    .then((link) => mount(<PlaygroundPage link={link} />))
    .catch(() => mount(<PlaygroundPage problem='That link is broken.' />));
}
