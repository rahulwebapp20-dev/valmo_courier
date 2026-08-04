/**
 * Valmo Courier Franchise - Lead Form Management & Validation
 */

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('leadForm');
    const submitBtn = document.getElementById('submitBtn');
    const formSpinner = document.getElementById('formSpinner');
    const successModal = document.getElementById('successModal');
    const errorModal = document.getElementById('errorModal');
    const errorText = document.getElementById('errorText');
    const closeSuccessBtn = document.getElementById('closeSuccessBtn');
    const closeErrorBtn = document.getElementById('closeErrorBtn');

    // 1. HELPER: Fetch Client IP Address
    let clientIp = 'Unknown';
    fetch('https://api.ipify.org?format=json')
        .then(response => response.json())
        .then(data => {
            clientIp = data.ip;
        })
        .catch(err => {
            console.warn('Unable to retrieve client IP address, using fallback.', err);
        });

    // 2. HELPER: Validation Functions
    const validateEmail = (email) => {
        const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        return re.test(String(email).toLowerCase());
    };

    const validatePhone = (phone) => {
        // Strict Indian mobile phone validation (10 digits starting with 6, 7, 8, 9)
        const re = /^[6-9]\d{9}$/;
        return re.test(phone);
    };

    const showError = (inputId, message) => {
        const errorSpan = document.getElementById(`${inputId}-error`);
        const inputElement = document.getElementById(inputId);
        if (errorSpan) errorSpan.textContent = message;
        if (inputElement) inputElement.classList.add('input-error');
    };

    const clearError = (inputId) => {
        const errorSpan = document.getElementById(`${inputId}-error`);
        const inputElement = document.getElementById(inputId);
        if (errorSpan) errorSpan.textContent = '';
        if (inputElement) inputElement.classList.remove('input-error');
    };

    // Real-time error validation on blur or input after interaction
    const requiredInputs = ['fullName', 'phone', 'state', 'city'];
    requiredInputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            // Trigger validation error on blur ONLY if left empty
            element.addEventListener('blur', () => {
                if (id === 'fullName' && !element.value.trim()) {
                    showError('fullName', 'Full name is required.');
                } else if (id === 'phone') {
                    const phoneVal = element.value.trim();
                    if (!phoneVal) {
                        showError('phone', 'Phone number is required.');
                    } else if (!validatePhone(phoneVal)) {
                        showError('phone', 'Please enter a valid 10-digit mobile number.');
                    }
                } else if (id === 'state' && !element.value) {
                    showError('state', 'Please select a preferred state.');
                } else if (id === 'city' && !element.value.trim()) {
                    showError('city', 'Preferred city/town is required.');
                }
            });

            // Watch input to clear errors in real-time as user types/interacts
            element.addEventListener('input', () => {
                const val = element.value.trim();
                if (id === 'fullName' && val) {
                    clearError('fullName');
                } else if (id === 'phone' && val && validatePhone(val)) {
                    clearError('phone');
                } else if (id === 'state' && element.value) {
                    clearError('state');
                } else if (id === 'city' && val) {
                    clearError('city');
                }
            });
            element.addEventListener('change', () => {
                if (element.value) {
                    clearError(id);
                }
            });
        }
    });

    // Optional fields watched for clearing only
    const optionalInputs = ['space'];
    optionalInputs.forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', () => clearError(id));
            element.addEventListener('change', () => clearError(id));
        }
    });

    // 3. FORM SUBMIT HANDLER
    if (form) {
        form.addEventListener('submit', async (e) => {
            e.preventDefault();

            // Clear any active errors first
            requiredInputs.forEach(id => clearError(id));
            optionalInputs.forEach(id => clearError(id));

            // Extract Values
            const fullName = document.getElementById('fullName').value.trim();
            const phone = document.getElementById('phone').value.trim();
            const state = document.getElementById('state').value;
            const city = document.getElementById('city').value.trim();
            const space = document.getElementById('space').value;

            // Form validations
            let isValid = true;

            if (!fullName) {
                showError('fullName', 'Full name is required.');
                isValid = false;
            }

            if (!phone) {
                showError('phone', 'Phone number is required.');
                isValid = false;
            } else if (!validatePhone(phone)) {
                showError('phone', 'Please enter a valid 10-digit mobile number.');
                isValid = false;
            }

            if (!state) {
                showError('state', 'Please select a preferred state.');
                isValid = false;
            }

            if (!city) {
                showError('city', 'Preferred city/town is required.');
                isValid = false;
            }

            if (!isValid) return; // Halt if validation fails

            // Enable loading state
            submitBtn.disabled = true;
            submitBtn.classList.add('loading');
            formSpinner.style.display = 'block';

            // Gather Data object
            const leadData = {
                full_name: fullName,
                phone: phone,
                email: "notprovided@valmo.com", // Removed from form, sending database placeholder
                state: state,
                city: city,
                investment_budget: "Not Provided", // Removed from form, sending database placeholder
                commercial_space: space || "Not Selected", // Optional field
                business_experience: "Not Provided", // Removed from form, sending database placeholder
                user_agent: navigator.userAgent,
                ip_address: clientIp,
                status: 'Pending'
            };

            // Database Insertion
            if (supabaseClient) {
                try {
                    const { data, error } = await supabaseClient
                        .from('franchise_leads')
                        .insert([leadData]);

                    if (error) throw error;

                    // Success state
                    window.location.href = 'thank-you.html';

                } catch (err) {
                    console.error('Supabase submission error:', err);
                    if (errorText) errorText.textContent = `Database error: ${err.message || 'Unable to save lead.'}`;
                    showModal(errorModal);
                } finally {
                    resetSubmitButton();
                }
            } else {
                // Fallback / Demonstration mode if Supabase keys aren't set
                console.warn(
                    "Supabase client not initialized. Submitting lead locally for demo purposes.",
                    leadData
                );
                
                setTimeout(() => {
                    window.location.href = 'thank-you.html';
                }, 1000);
            }
        });
    }

    // 4. MODAL MANAGEMENT UTILITIES
    const showModal = (modalElement) => {
        if (modalElement) {
            modalElement.classList.add('active');
            modalElement.setAttribute('aria-hidden', 'false');
            // Disable background scroll
            document.body.style.overflow = 'hidden';
        }
    };

    const hideModal = (modalElement) => {
        if (modalElement) {
            modalElement.classList.remove('active');
            modalElement.setAttribute('aria-hidden', 'true');
            // Restore background scroll
            document.body.style.overflow = '';
        }
    };

    const resetSubmitButton = () => {
        submitBtn.disabled = false;
        submitBtn.classList.remove('loading');
        formSpinner.style.display = 'none';
    };

    if (closeSuccessBtn) {
        closeSuccessBtn.addEventListener('click', () => hideModal(successModal));
    }

    if (closeErrorBtn) {
        closeErrorBtn.addEventListener('click', () => hideModal(errorModal));
    }

    // Close modals on clicking backdrop
    [successModal, errorModal].forEach(modal => {
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    hideModal(modal);
                }
            });
        }
    });
});
