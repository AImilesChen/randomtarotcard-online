import topics from '../../content/money-topics.json';
import { followUp } from './love-setup';
import { metric } from './analytics';

type Key = keyof typeof topics;

// No free-text input. The guide's preset question stays in memory for this draw.
export function moneySetup(setup: HTMLElement, begin: () => void) {
  let focus: Key | undefined;
  let promptIndex: number | undefined;
  let prompt = '';
  function choose(button: HTMLElement) {
    const key = button.dataset.situation ?? button.dataset.focus;
    if (key && !Object.hasOwn(topics, key)) return;
    focus = key as Key | undefined;
    promptIndex = button.dataset.prompt === undefined ? undefined : Number(button.dataset.prompt);
    prompt = promptIndex === undefined ? '' : button.textContent.trim();
    if (focus) metric('money_topic_selected','money','money3',prompt ? 'example' : 'direct');
    setup.querySelector<HTMLElement>('.switch')!.hidden = false;
    begin();
  }
  for (const b of setup.querySelectorAll<HTMLButtonElement>('[data-situation],.loveSkip'))
    b.onclick = () => choose(b);
  return {
    get focus() { return focus; },
    get promptIndex() { return promptIndex; },
    get current() { return focus ? topics[focus] : undefined; },
    get prompt() { return prompt; },
    example: choose,
    change() {
      setup.querySelector<HTMLElement>('.switch')!.hidden = true;
      setup.querySelector<HTMLButtonElement>(focus ? '[data-situation="' + focus + '"]' : '.loveSkip')?.focus({preventScroll:true});
    },
    reset() {
      focus = promptIndex = undefined;
      prompt = '';
      setup.querySelector<HTMLElement>('.switch')!.hidden = false;
    },
    summary() {
      return focus ? '<div class="loveFocus"></div>' : '';
    },
    renderText(stage: HTMLElement) {
      const label = stage.querySelector('.loveFocus');
      if (label && focus) label.textContent = prompt || topics[focus].topic;
    },
    followUp(stage: HTMLElement, items: string[][]) {
      followUp(stage, items);
      stage.querySelector('.lovePrompts')?.addEventListener('click', event => {
        if ((event.target as HTMLElement).closest('button[aria-pressed="true"]'))
          metric('money_follow_up','money','money3');
      });
    }
  };
}
