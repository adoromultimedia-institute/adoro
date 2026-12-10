(() => {
  const form = document.getElementById('course-enquiry-form');
  if (!form) return;
  const date = document.getElementById('enquiry-date');
  const now = new Date();
  date.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const value = (key, fallback = '') => String(data.get(key) || fallback).trim();
    const body = [
      'Hello Adoro Multimedia,', '', 'I would like to enquire about your courses.', '',
      `Date: ${value('date')}`, `Name: ${value('name')}`, `Mobile: ${value('number')}`,
      `Email: ${value('email')}`, `Course: ${value('course', 'Help me choose a course')}`,
      `Preferred branch: ${value('branch', 'No preference yet')}`,
      `Preferred start: ${value('start', 'Still exploring')}`, '', 'Message:', value('message'),
    ].join('\r\n');
    const url = `mailto:info@adoromultimedia.com?subject=${encodeURIComponent('Course enquiry from ' + value('name'))}&body=${encodeURIComponent(body)}`;
    const status = document.getElementById('enquiry-status');
    status.textContent = 'Your email app has been requested to open. Review and send the draft to complete your enquiry. If it did not open, ';
    const retry = document.createElement('a');
    retry.href = url;
    retry.textContent = 'open the email draft';
    status.append(retry, ' or call 96004 88861. Your details have not been submitted by this page.');
    window.location.href = url;
  });
})();
