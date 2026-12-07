import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const errors = new Rate('http_errors');
const BASE_URL = __ENV.BASE_URL || 'http://localhost:5000';

export const options = {
    vus: 5,
    duration: '1m',
    thresholds: {
        http_errors: ['rate<0.01'],
    },
};

function request(name, path, token = null) {
    const params = {
        headers: token
            ? { Authorization: `Bearer ${token}` }
            : {},
        tags: { endpoint: name },
    };

    const response = http.get(`${BASE_URL}${path}`, params);

    const success = check(response, {
        [`${name}: HTTP 200`]: (r) => r.status === 200,
    });

    errors.add(!success);
}

export default function () {
    request('home', '/');
    request('meetings_student', '/meetings', __ENV.K6_TOKEN_STUDENT);
    request('tasks_student', '/tasks', __ENV.K6_TOKEN_STUDENT);
    request('dashboard_company', '/api/dashboard', __ENV.K6_TOKEN_COMPANY);
    request('projects_company', '/api/project/supervisor/all', __ENV.K6_TOKEN_COMPANY);

    sleep(1);
}
