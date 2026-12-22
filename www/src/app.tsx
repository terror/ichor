import { Hero } from './components/hero';
import { Nav } from './components/nav';
import { Playground } from './components/playground';

export function App() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Playground />
      </main>
    </>
  );
}
