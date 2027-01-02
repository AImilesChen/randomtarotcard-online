interface Topic { topic:string; hint:string; slots:string[]; picks:string[] }

export function followUp(container: HTMLElement, items: string[][]) {
  const section = document.createElement('section');
  section.className = 'loveFollow';
  section.innerHTML = '<h2>Ask about these cards</h2><div class="lovePrompts"></div><div class="loveReply" role="status" hidden></div>';
  const group = section.querySelector('.lovePrompts')!;
  const reply = section.querySelector<HTMLElement>('.loveReply')!;
  for (const [title, answer] of items) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.setAttribute('aria-pressed', 'false');
    button.onclick = () => {
      const open = button.getAttribute('aria-pressed') !== 'true';
      group.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button && open)));
      reply.hidden = !open;
      reply.textContent = open ? answer : '';
      if (open) reply.scrollIntoView({block:'nearest'});
    };
    group.append(button);
  }
  container.querySelector('.guidedTogether')!.after(section);
}

export function topicSetup<K extends string>(setup: HTMLElement, question: HTMLTextAreaElement, situations: Record<K, Topic>, area:'career'|'love') {
  const choices = [...setup.querySelectorAll<HTMLButtonElement>('[data-situation]')];
  const topics = setup.querySelector<HTMLElement>('.loveStart')!;
  const ask = setup.querySelector<HTMLElement>('.loveAsk')!;
  const title = ask.querySelector('h2')!;
  const count = setup.querySelector<HTMLElement>('#loveCount')!;
  const clear = setup.querySelector<HTMLButtonElement>('#loveClear')!;
  const start = setup.querySelector<HTMLButtonElement>('.primary')!;
  const skip = setup.querySelector<HTMLButtonElement>('.loveSkip')!;
  const label = start.lastChild!;
  const original = label.textContent;
  const reverse = setup.querySelector<HTMLElement>('.switch')!;
  let focus: K | undefined;
  const illustration = ask.querySelector('img')!;
  let promptIndex: number | undefined;
  let editingHand = false;

  function update() {
    clear.hidden = !question.value.length;
    count.textContent = question.value.length + ' / ' + question.maxLength;
  }
  function showTopics() {
    ask.hidden = true;
    topics.hidden = false;
    skip.textContent = editingHand ? 'Return without a topic →' : 'Skip & draw 3 cards →';
  }
  function choose(key?: K) {
    if (key !== focus && promptIndex !== undefined) {
      question.value = '';
      promptIndex = undefined;
    }
    focus = key;
    title.textContent = key ? situations[key].topic : 'Your ' + area + ' reading';
    question.placeholder = key ? situations[key].hint + ' (optional)' : 'Your question (optional)';
    illustration.hidden = !key;
    if (key) illustration.src = '/' + area + '/' + key + '.webp';
    topics.hidden = true;
    ask.hidden = false;
    update();
  }
  function editing(edit: boolean) {
    editingHand = edit;
    ask.classList.toggle('loveEditMode', edit);
    reverse.hidden = edit;
    label.textContent = edit ? 'Return to my cards' : original;
    if (edit) choose(focus);
  }
  for (const choice of choices) {
    choice.onclick = () => {
      choose(choice.dataset.situation as K);
      title.focus({preventScroll:true});
      scrollTo(0, 0);
    };
  }
  setup.querySelector<HTMLButtonElement>('.loveChange')!.onclick = () => {
    showTopics();
    const active = choices.find(c => c.dataset.situation === focus) ?? choices[0];
    active.focus({preventScroll:true});
    scrollTo(0, 0);
    if (active.getBoundingClientRect().bottom > innerHeight) active.scrollIntoView({block:'center'});
  };
  skip.onclick = () => {
    choose();
    start.click();
  };
  question.oninput = () => { promptIndex = undefined; update(); };
  clear.onclick = () => {
    question.value = '';
    promptIndex = undefined;
    update();
    question.focus();
  };
  update();
  return {
    followUp,
    editing,
    get promptIndex() { return promptIndex; },
    get focus() { return focus; },
    get current() { return focus && situations[focus]; },
    example(button: HTMLElement) {
      choose(button.dataset.focus as K);
      if (!question.value.trim() || promptIndex !== undefined) {
        question.value = button.textContent.trim();
        promptIndex = Number(button.dataset.prompt);
        update();
      }
      question.focus({preventScroll:true});
      question.scrollIntoView({block:'center',behavior:'instant'});
    },
    reset() {
      editing(false);
      question.value = '';
      focus = promptIndex = undefined;
      update();
      showTopics();
    },
    summary(picking: boolean) {
      const label = focus ? situations[focus].topic : '';
      if (!question.value.trim() && !label) return picking ? '<button type="button" class="loveEdit text" data-action="edit-love">Add a question</button>' : '';
      const summary = question.value.trim()
        ? '<details class="loveFocus"' + (picking ? '' : ' open') + '><summary>' + (label ? label + ' · ' : '') + 'Your question</summary><p></p></details>'
        : '<div class="loveFocus">' + label + '</div>';
      return summary + (picking ? '<button type="button" class="loveEdit text" data-action="edit-love">Edit focus</button>' : '');
    },
    renderText(stage: HTMLElement) {
      const target = stage.querySelector('.loveFocus p');
      if (target) target.textContent = question.value.trim();
    },
  };
}
