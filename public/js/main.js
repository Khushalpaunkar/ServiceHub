(function () {
  'use strict';

  // Mobile navigation toggle
  var navToggle = document.querySelector('[data-nav-toggle]');
  var navMenu = document.querySelector('[data-nav-menu]');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', function () {
      var open = navMenu.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Dismissible alerts
  document.addEventListener('click', function (event) {
    var closeBtn = event.target.closest('[data-dismiss]');
    if (closeBtn) {
      var alert = closeBtn.closest('.alert');
      if (alert) alert.remove();
    }
  });

  // Register form: provider-specific fields
  var registerForm = document.querySelector('[data-register-form]');
  if (registerForm) {
    var roleInputs = registerForm.querySelectorAll('[data-role-toggle]');
    var providerFields = registerForm.querySelector('[data-provider-fields]');
    var requiredProviderInputs = providerFields
      ? providerFields.querySelectorAll('input, select')
      : [];

    function syncRoleFields() {
      var selected = registerForm.querySelector('[data-role-toggle]:checked');
      var isProvider = selected && selected.value === 'provider';
      if (providerFields) {
        providerFields.classList.toggle('is-visible', isProvider);
      }
      requiredProviderInputs.forEach(function (input) {
        if (isProvider) {
          input.setAttribute('required', 'required');
        } else {
          input.removeAttribute('required');
        }
      });
    }

    roleInputs.forEach(function (input) {
      input.addEventListener('change', syncRoleFields);
    });
    syncRoleFields();
  }

  // Booking form: show duration based on chosen times
  var bookingForm = document.querySelector('[data-booking-form]');
  if (bookingForm) {
    var startInput = bookingForm.querySelector('[data-start-time]');
    var endInput = bookingForm.querySelector('[data-end-time]');
    var durationLabel = document.querySelector('[data-duration-label]');

    function toMinutes(value) {
      if (!value || value.indexOf(':') === -1) return null;
      var parts = value.split(':');
      return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    }

    function updateDuration() {
      if (!startInput || !endInput || !durationLabel) return;
      var start = toMinutes(startInput.value);
      var end = toMinutes(endInput.value);
      if (start === null || end === null) return;
      var diff = end - start;
      if (diff <= 0) {
        durationLabel.textContent = 'End time must be later';
        return;
      }
      var hours = Math.floor(diff / 60);
      var mins = diff % 60;
      var text = '';
      if (hours) text += hours + 'h ';
      if (mins) text += mins + 'm';
      durationLabel.textContent = text.trim() || '0m';
    }

    if (startInput) startInput.addEventListener('change', updateDuration);
    if (endInput) endInput.addEventListener('change', updateDuration);
    updateDuration();
  }

  // CSP-safe confirmations via data-confirm
  document.addEventListener('submit', function (event) {
    var form = event.target;
    if (form.matches('[data-confirm]')) {
      var message = form.getAttribute('data-confirm') || 'Are you sure?';
      if (!window.confirm(message)) {
        event.preventDefault();
      }
    }
  });
})();
