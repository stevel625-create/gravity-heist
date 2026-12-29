// Monetization adapter. The game only calls COMMERCE.buy(product) and COMMERCE.rewardedAd().
// Both are stand-ins here: nothing is charged and no ad network is contacted. To ship, replace
// the two functions with your billing SDK and ad SDK; each resolves true when the player has
// paid, or has watched to the end.
{
const PRODUCTS = [
  { id: 'casino', kind: 'Premium missions', name: 'Zero-G casino', price: '$4.99', text: '25 extra levels, each with two artifacts, set in a casino that never closes.' },
  { id: 'kit', kind: 'Equipment pack', name: 'Professional\u2019s kit', price: '$2.99', text: 'One extra glove charge, EMP and blueprint on every heist, for good.' },
  { id: 'skins', kind: 'Character skins', name: 'Opening night suits', price: '$1.99', text: 'The Opera and Ghost suits, for the whole crew.' }];

const buy = p => GAME.ask('Demo purchase', `<p>In the released game, ${p.name} would cost ${p.price} and the store\u2019s payment sheet would open here. This demo takes no payment.</p>`, [['Unlock for free', true], ['Cancel', false]]);

const rewardedAd = () => new Promise(ok => {
  let n = 5;
  const end = r => { clearInterval(t); ok(r); };
  GAME.ask('Ad placeholder', '<p>A rewarded video plays here in the released game.</p><div class="ad"><b id="adn">5</b>seconds left</div>', [['Skip, no reward', false]]).then(() => end(false));
  const t = setInterval(() => { if (--n > 0) document.getElementById('adn').textContent = n; else { end(true); GAME.close(); } }, 1000);
});
globalThis.COMMERCE = { PRODUCTS, buy, rewardedAd };
}
