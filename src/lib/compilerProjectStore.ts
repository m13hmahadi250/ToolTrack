import JSZip from 'jszip';

export type CompilerLanguage = 'python' | 'cpp' | 'c';

export interface ProjectFile {
  name: string;
  content: string;
  isBinary?: boolean;
  mimeType?: string;
  size?: number;
  updatedAt: number;
}

export interface NotebookCellData {
  id: string;
  type: 'code' | 'markdown';
  content: string;
  executionCount?: number | null;
  stdout?: string;
  stderr?: string;
  plots?: string[];
  dataframes?: Array<{
    name: string;
    rows: number;
    cols: number;
    columns: string[];
    dtypes: Record<string, string>;
    previewRows: Record<string, any>[];
    csvContent: string;
  }>;
  executionTimeMs?: number;
  status?: 'idle' | 'running' | 'completed' | 'error';
}

export interface CompilerProject {
  id: string;
  name: string;
  language: CompilerLanguage;
  files: ProjectFile[];
  activeFileName: string;
  stdin: string;
  notebookCells?: NotebookCellData[];
  createdAt: number;
  updatedAt: number;
}

export interface CodeTemplate {
  id: string;
  name: string;
  language: CompilerLanguage;
  category: string;
  description: string;
  fileName: string;
  code: string;
  defaultStdin?: string;
  sampleFiles?: Array<{ name: string; content: string }>;
}

const PROJECTS_STORAGE_KEY = 'tooltrack_compiler_projects_v2';
const ACTIVE_PROJECT_ID_KEY = 'tooltrack_compiler_active_project_v2';
const LANGUAGE_DRAFT_KEY_PREFIX = 'tooltrack_compiler_lang_draft_';
const IDB_PROJECTS_DB = 'tooltrack_compiler_projects_idb_v1';
const IDB_PROJECTS_STORE = 'projects';

/**
 * Minimal clean starter code for new files and default projects.
 * No predefined scientific bloat, CSV files, or helper scripts.
 */
export const MINIMAL_HELLO_WORLD: Record<CompilerLanguage, string> = {
  python: `print("Hello, World!")\n`,
  cpp: `#include <iostream>\n\nint main() {\n    std::cout << "Hello, World!" << std::endl;\n    return 0;\n}\n`,
  c: `#include <stdio.h>\n\nint main(void) {\n    printf("Hello, World!\\n");\n    return 0;\n}\n`,
};

/**
 * Optional examples accessible ONLY when the user explicitly selects one from the Examples menu.
 */
export const COMPILER_TEMPLATES: CodeTemplate[] = [
  {
    id: 'py-hello',
    name: 'Hello World (Minimal)',
    language: 'python',
    category: 'Starter',
    description: 'Clean minimal Python 3 program.',
    fileName: 'main.py',
    code: MINIMAL_HELLO_WORLD.python,
  },
  {
    id: 'py-pandas-matplotlib',
    name: 'Pandas & Matplotlib Sales Chart',
    language: 'python',
    category: 'Data Science',
    description: 'DataFrame creation, mean calculation, and Matplotlib bar chart.',
    fileName: 'main.py',
    code: `import pandas as pd
import matplotlib.pyplot as plt

data = {
    "Product": ["Pen", "Book", "Bag"],
    "Sales": [120, 300, 500]
}

df = pd.DataFrame(data)

print(df)
print("Average:", df["Sales"].mean())

plt.bar(df["Product"], df["Sales"], color="#2563eb")
plt.title("Product Sales")
plt.xlabel("Product")
plt.ylabel("Sales")
plt.show()
`,
  },
  {
    id: 'py-data-cleaning',
    name: 'Pandas Missing Data Imputation',
    language: 'python',
    category: 'Data Science',
    description: 'Inspect null values and impute missing numeric columns with column means.',
    fileName: 'main.py',
    code: `import pandas as pd

data = {
    "Name": ["Alice", "Bob", "Charlie", "Diana", "Evan"],
    "Age": [20, 21, None, 22, 21],
    "City": ["Dhaka", "Dhaka", "Chittagong", "Dhaka", "Chittagong"],
    "Score": [82, 75, 90, None, 85]
}

df = pd.DataFrame(data)
print("Missing values per column:")
print(df.isnull().sum())

df["Age"] = df["Age"].fillna(df["Age"].mean())
df["Score"] = df["Score"].fillna(df["Score"].mean())

print("\\nCleaned DataFrame:")
print(df)
`,
  },
  {
    id: 'py-sklearn-regression',
    name: 'Scikit-Learn Linear Regression & Scaling',
    language: 'python',
    category: 'Machine Learning',
    description: 'Train/test split, StandardScaler normalization, and LinearRegression R2 evaluation.',
    fileName: 'main.py',
    code: `import numpy as np
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_squared_error, r2_score

np.random.seed(42)
X = np.linspace(1, 20, 40).reshape(-1, 1)
y = 3.5 * X.squeeze() + 7.0 + np.random.normal(0, 2.0, size=40)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)
X_test_scaled = scaler.transform(X_test)

model = LinearRegression()
model.fit(X_train_scaled, y_train)
preds = model.predict(X_test_scaled)

print(f"Learned Coefficient: {model.coef_[0]:.4f}")
print(f"Intercept:           {model.intercept_:.4f}")
print(f"Test MSE:            {mean_squared_error(y_test, preds):.4f}")
print(f"Test R2 Score:       {r2_score(y_test, preds):.4f}")
`,
  },
  {
    id: 'cpp-hello',
    name: 'Hello World (C++20)',
    language: 'cpp',
    category: 'Starter',
    description: 'Clean minimal C++20 starter program.',
    fileName: 'main.cpp',
    code: MINIMAL_HELLO_WORLD.cpp,
  },
  {
    id: 'cpp-stl-algorithms',
    name: 'C++20 STL Vector & Sorting',
    language: 'cpp',
    category: 'Algorithms',
    description: 'Demonstrates std::vector, std::sort, and standard input.',
    fileName: 'main.cpp',
    defaultStdin: '5\n42 15 8 99 23\n',
    code: `#include <iostream>
#include <vector>
#include <algorithm>
#include <numeric>

int main() {
    int n = 5;
    if (!(std::cin >> n) || n <= 0) {
        n = 5;
    }

    std::vector<int> nums(n);
    for (int i = 0; i < n; ++i) {
        if (!(std::cin >> nums[i])) {
            nums[i] = (i + 1) * 10;
        }
    }

    std::sort(nums.begin(), nums.end());
    long long total = std::accumulate(nums.begin(), nums.end(), 0LL);

    std::cout << "Sorted (" << n << " elements): ";
    for (int x : nums) std::cout << x << " ";
    std::cout << "\\nSum: " << total << std::endl;
    return 0;
}
`,
  },
  {
    id: 'cpp-competitive-programming',
    name: 'Competitive Programming (Multi-Testcase)',
    language: 'cpp',
    category: 'Competitive',
    description: 'C++20 bits/stdc++.h, fast I/O, using ll = long long, and multi-testcase solver.',
    fileName: 'main.cpp',
    defaultStdin: '2\n4\n1 2 5 6\n3\n100 100 100\n',
    code: `#include <bits/stdc++.h>
using namespace std;

using ll = long long;

ll solve(vector<ll> a) {
    ll sum = 0;
    for (ll x : a) sum += x;
    return sum;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int t = 1;
    if (!(cin >> t)) return 0;

    while (t--) {
        int n;
        cin >> n;
        vector<ll> a(n);
        for (int i = 0; i < n; i++) cin >> a[i];
        cout << solve(a) << "\\n";
    }
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-liang-barsky',
    name: 'OpenGL: Liang-Barsky Line Clipping (WASD)',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Interactive Liang-Barsky line clipper with GL/glut.h and WASD clipping window controls.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>
#include <stdio.h>
#include <algorithm>

float xmin = -0.5f, ymin = -0.5f, xmax = 0.5f, ymax = 0.5f;
float x1_p = -0.8f, y1_p = -0.6f, x2_p = 0.85f, y2_p = 0.7f;

void liangBarsky(float x0, float y0, float x1, float y1) {
    float dx = x1 - x0, dy = y1 - y0;
    float p[4] = {-dx, dx, -dy, dy};
    float q[4] = {x0 - xmin, xmax - x0, y0 - ymin, ymax - y0};
    float u1 = 0.0f, u2 = 1.0f;

    for (int i = 0; i < 4; i++) {
        if (p[i] == 0.0f) {
            if (q[i] < 0.0f) return;
        } else {
            float t = q[i] / p[i];
            if (p[i] < 0.0f) u1 = std::max(u1, t);
            else u2 = std::min(u2, t);
        }
    }

    if (u1 <= u2) {
        float cx1 = x0 + u1 * dx, cy1 = y0 + u1 * dy;
        float cx2 = x0 + u2 * dx, cy2 = y0 + u2 * dy;
        glColor3f(0.1f, 0.95f, 0.45f);
        glLineWidth(3.0f);
        glBegin(GL_LINES);
        glVertex2f(cx1, cy1);
        glVertex2f(cx2, cy2);
        glEnd();
    }
}

void display() {
    glClearColor(0.06f, 0.09f, 0.16f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);

    glColor3f(0.35f, 0.65f, 1.0f);
    glLineWidth(2.0f);
    glBegin(GL_LINE_LOOP);
    glVertex2f(xmin, ymin);
    glVertex2f(xmax, ymin);
    glVertex2f(xmax, ymax);
    glVertex2f(xmin, ymax);
    glEnd();

    glColor3f(0.95f, 0.3f, 0.35f);
    glLineWidth(1.5f);
    glBegin(GL_LINES);
    glVertex2f(x1_p, y1_p);
    glVertex2f(x2_p, y2_p);
    glEnd();

    liangBarsky(x1_p, y1_p, x2_p, y2_p);
    liangBarsky(-0.85f, 0.7f, 0.85f, -0.7f);

    glFlush();
}

void keyboard(unsigned char key, int x, int y) {
    (void)x; (void)y;
    float step = 0.05f;
    if (key == 'w' || key == 'W') { ymin += step; ymax += step; }
    else if (key == 's' || key == 'S') { ymin -= step; ymax -= step; }
    else if (key == 'a' || key == 'A') { xmin -= step; xmax -= step; }
    else if (key == 'd' || key == 'D') { xmin += step; xmax += step; }
    else if (key == 'r' || key == 'R') { xmin = -0.5f; ymin = -0.5f; xmax = 0.5f; ymax = 0.5f; }
    glutPostRedisplay();
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_SINGLE | GLUT_RGB);
    glutInitWindowSize(600, 600);
    glutCreateWindow("Liang-Barsky Line Clipping (Use W/A/S/D)");
    glMatrixMode(GL_PROJECTION);
    glLoadIdentity();
    gluOrtho2D(-1.0, 1.0, -1.0, 1.0);
    glutDisplayFunc(display);
    glutKeyboardFunc(keyboard);
    printf("Liang-Barsky active! Click the canvas and press W/A/S/D to move the window, R to reset.\\n");
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-cohen-sutherland',
    name: 'OpenGL: Cohen-Sutherland Clipping',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Region outcode line clipping algorithm rendered with OpenGL & GLUT.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>

const int INSIDE = 0, LEFT = 1, RIGHT = 2, BOTTOM = 4, TOP = 8;
float x_min = 120, y_min = 120, x_max = 380, y_max = 380;

int computeOutCode(float x, float y) {
    int code = INSIDE;
    if (x < x_min) code |= LEFT;
    else if (x > x_max) code |= RIGHT;
    if (y < y_min) code |= BOTTOM;
    else if (y > y_max) code |= TOP;
    return code;
}

void drawCohenSutherland(float x0, float y0, float x1, float y1) {
    glColor3f(0.95f, 0.35f, 0.35f);
    glLineWidth(1.5f);
    glBegin(GL_LINES);
    glVertex2f(x0, y0);
    glVertex2f(x1, y1);
    glEnd();

    int out0 = computeOutCode(x0, y0);
    int out1 = computeOutCode(x1, y1);
    bool accept = false;

    while (true) {
        if (!(out0 | out1)) { accept = true; break; }
        else if (out0 & out1) { break; }
        else {
            float x = 0, y = 0;
            int out = out0 ? out0 : out1;
            if (out & TOP) { x = x0 + (x1 - x0) * (y_max - y0) / (y1 - y0); y = y_max; }
            else if (out & BOTTOM) { x = x0 + (x1 - x0) * (y_min - y0) / (y1 - y0); y = y_min; }
            else if (out & RIGHT) { y = y0 + (y1 - y0) * (x_max - x0) / (x1 - x0); x = x_max; }
            else if (out & LEFT) { y = y0 + (y1 - y0) * (x_min - x0) / (x1 - x0); x = x_min; }
            if (out == out0) { x0 = x; y0 = y; out0 = computeOutCode(x0, y0); }
            else { x1 = x; y1 = y; out1 = computeOutCode(x1, y1); }
        }
    }

    if (accept) {
        glColor3f(0.15f, 0.9f, 0.5f);
        glLineWidth(3.0f);
        glBegin(GL_LINES);
        glVertex2f(x0, y0);
        glVertex2f(x1, y1);
        glEnd();
    }
}

void display() {
    glClearColor(0.06f, 0.09f, 0.16f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);

    glColor3f(0.4f, 0.7f, 1.0f);
    glLineWidth(2.0f);
    glBegin(GL_LINE_LOOP);
    glVertex2f(x_min, y_min);
    glVertex2f(x_max, y_min);
    glVertex2f(x_max, y_max);
    glVertex2f(x_min, y_max);
    glEnd();

    drawCohenSutherland(50, 70, 450, 420);
    drawCohenSutherland(60, 340, 440, 140);
    drawCohenSutherland(250, 40, 250, 460);
    glFlush();
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_SINGLE | GLUT_RGB);
    glutInitWindowSize(500, 500);
    glutCreateWindow("Cohen-Sutherland Line Clipping");
    glMatrixMode(GL_PROJECTION);
    glLoadIdentity();
    gluOrtho2D(0, 500, 0, 500);
    glutDisplayFunc(display);
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-dda-bresenham',
    name: 'OpenGL: DDA & Bresenham Line Drawing',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Rasterize lines pixel-by-pixel using DDA and Bresenham algorithms.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>
#include <cmath>

void plotPoint(int x, int y) {
    glBegin(GL_POINTS);
    glVertex2i(x, y);
    glEnd();
}

void drawDDA(int x1, int y1, int x2, int y2) {
    float dx = (float)(x2 - x1), dy = (float)(y2 - y1);
    int steps = (int)(std::fabs(dx) > std::fabs(dy) ? std::fabs(dx) : std::fabs(dy));
    float xi = dx / steps, yi = dy / steps;
    float x = (float)x1, y = (float)y1;
    for (int i = 0; i <= steps; i++) {
        plotPoint((int)std::round(x), (int)std::round(y));
        x += xi;
        y += yi;
    }
}

void drawBresenham(int x1, int y1, int x2, int y2) {
    int dx = std::abs(x2 - x1), dy = std::abs(y2 - y1);
    int sx = (x1 < x2) ? 1 : -1, sy = (y1 < y2) ? 1 : -1;
    int err = dx - dy;
    while (true) {
        plotPoint(x1, y1);
        if (x1 == x2 && y1 == y2) break;
        int e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x1 += sx; }
        if (e2 < dx) { err += dx; y1 += sy; }
    }
}

void display() {
    glClearColor(0.05f, 0.08f, 0.14f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);
    glPointSize(3.0f);

    glColor3f(0.25f, 0.78f, 1.0f);
    drawDDA(60, 120, 440, 380);

    glColor3f(1.0f, 0.65f, 0.2f);
    drawBresenham(60, 380, 440, 120);

    glFlush();
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_SINGLE | GLUT_RGB);
    glutInitWindowSize(500, 500);
    glutCreateWindow("DDA & Bresenham Line Drawing");
    gluOrtho2D(0, 500, 0, 500);
    glutDisplayFunc(display);
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-midpoint-circle',
    name: 'OpenGL: Midpoint Circle Algorithm',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Concentric 8-way symmetric circles rendered via Midpoint Circle algorithm.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>

void plot8Way(int xc, int yc, int x, int y) {
    glBegin(GL_POINTS);
    glVertex2i(xc + x, yc + y);
    glVertex2i(xc - x, yc + y);
    glVertex2i(xc + x, yc - y);
    glVertex2i(xc - x, yc - y);
    glVertex2i(xc + y, yc + x);
    glVertex2i(xc - y, yc + x);
    glVertex2i(xc + y, yc - x);
    glVertex2i(xc - y, yc - x);
    glEnd();
}

void midpointCircle(int xc, int yc, int r) {
    int x = 0, y = r;
    int d = 1 - r;
    plot8Way(xc, yc, x, y);
    while (x < y) {
        if (d < 0) {
            d += 2 * x + 3;
        } else {
            d += 2 * (x - y) + 5;
            y--;
        }
        x++;
        plot8Way(xc, yc, x, y);
    }
}

void display() {
    glClearColor(0.04f, 0.06f, 0.13f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);
    glPointSize(3.0f);

    glColor3f(0.3f, 0.9f, 0.6f);
    midpointCircle(250, 250, 180);
    glColor3f(0.35f, 0.7f, 1.0f);
    midpointCircle(250, 250, 120);
    glColor3f(1.0f, 0.8f, 0.3f);
    midpointCircle(250, 250, 60);
    glFlush();
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_SINGLE | GLUT_RGB);
    glutInitWindowSize(500, 500);
    glutCreateWindow("Midpoint Circle Drawing");
    gluOrtho2D(0, 500, 0, 500);
    glutDisplayFunc(display);
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-2d-transforms',
    name: 'OpenGL: 2D Interactive Transformations',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Translate (WASD), Rotate (Q/E), and Scale (+/-) a polygon using OpenGL matrix stack.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>

float tx = 0.0f, ty = 0.0f, angleDeg = 15.0f, scaleFactor = 1.0f;

void display() {
    glClearColor(0.06f, 0.09f, 0.16f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT);

    glColor3f(0.2f, 0.28f, 0.42f);
    glBegin(GL_LINES);
    glVertex2f(-1.0f, 0.0f); glVertex2f(1.0f, 0.0f);
    glVertex2f(0.0f, -1.0f); glVertex2f(0.0f, 1.0f);
    glEnd();

    glPushMatrix();
    glTranslatef(tx, ty, 0.0f);
    glRotatef(angleDeg, 0.0f, 0.0f, 1.0f);
    glScalef(scaleFactor, scaleFactor, 1.0f);

    glColor3f(0.25f, 0.78f, 1.0f);
    glBegin(GL_POLYGON);
    glVertex2f(-0.25f, -0.2f);
    glVertex2f(0.25f, -0.2f);
    glVertex2f(0.32f, 0.22f);
    glVertex2f(0.0f, 0.4f);
    glVertex2f(-0.32f, 0.22f);
    glEnd();

    glPopMatrix();
    glFlush();
}

void keyboard(unsigned char key, int x, int y) {
    (void)x; (void)y;
    if (key == 'w' || key == 'W') ty += 0.06f;
    else if (key == 's' || key == 'S') ty -= 0.06f;
    else if (key == 'a' || key == 'A') tx -= 0.06f;
    else if (key == 'd' || key == 'D') tx += 0.06f;
    else if (key == 'q' || key == 'Q') angleDeg += 10.0f;
    else if (key == 'e' || key == 'E') angleDeg -= 10.0f;
    else if (key == '+' || key == '=') scaleFactor *= 1.1f;
    else if (key == '-') scaleFactor *= 0.9f;
    glutPostRedisplay();
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_SINGLE | GLUT_RGB);
    glutInitWindowSize(550, 550);
    glutCreateWindow("2D Transformations (WASD + Q/E + +/-)");
    gluOrtho2D(-1.0, 1.0, -1.0, 1.0);
    glutDisplayFunc(display);
    glutKeyboardFunc(keyboard);
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'cpp-opengl-3d-cube',
    name: 'OpenGL: 3D Rotating Cube (WebGL)',
    language: 'cpp',
    category: 'Computer Graphics',
    description: 'Animated 3D wireframe/solid cube with depth buffer and glutTimerFunc.',
    fileName: 'main.cpp',
    code: `#include <GL/glut.h>

float rotAngle = 0.0f;

void display() {
    glClearColor(0.05f, 0.08f, 0.15f, 1.0f);
    glClear(GL_COLOR_BUFFER_BIT | GL_DEPTH_BUFFER_BIT);
    glLoadIdentity();
    gluLookAt(0.0, 1.4, 3.2, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0);

    glRotatef(rotAngle, 0.4f, 1.0f, 0.2f);
    glColor3f(0.25f, 0.72f, 1.0f);
    glutWireCube(1.4);

    glColor3f(0.15f, 0.45f, 0.85f);
    glutSolidCube(0.7);
    glutSwapBuffers();
}

void timer(int v) {
    (void)v;
    rotAngle += 1.6f;
    if (rotAngle >= 360.0f) rotAngle -= 360.0f;
    glutPostRedisplay();
    glutTimerFunc(16, timer, 0);
}

int main(int argc, char** argv) {
    glutInit(&argc, argv);
    glutInitDisplayMode(GLUT_DOUBLE | GLUT_RGB | GLUT_DEPTH);
    glutInitWindowSize(600, 500);
    glutCreateWindow("3D Rotating Cube");
    glEnable(GL_DEPTH_TEST);
    glMatrixMode(GL_PROJECTION);
    glLoadIdentity();
    gluPerspective(45.0, 1.2, 0.1, 100.0);
    glMatrixMode(GL_MODELVIEW);
    glutDisplayFunc(display);
    glutTimerFunc(16, timer, 0);
    glutMainLoop();
    return 0;
}
`,
  },
  {
    id: 'c-hello',
    name: 'Hello World (C17)',
    language: 'c',
    category: 'Starter',
    description: 'Clean minimal C17 starter program.',
    fileName: 'main.c',
    code: MINIMAL_HELLO_WORLD.c,
  },
  {
    id: 'c-pointers-structs',
    name: 'C17 Recursion & Array Analytics',
    language: 'c',
    category: 'Systems',
    description: 'Factorial recursion and array average in standard C17.',
    fileName: 'main.c',
    defaultStdin: '6\n',
    code: `#include <stdio.h>

long long factorial(int n) {
    if (n <= 1) return 1;
    return (long long)n * factorial(n - 1);
}

int main(void) {
    int n = 6;
    if (scanf("%d", &n) != 1) {
        n = 6;
    }
    printf("Factorial of %d = %lld\\n", n, factorial(n));
    return 0;
}
`,
  },
];

export function getDefaultFileName(language: CompilerLanguage): string {
  if (language === 'python') return 'main.py';
  if (language === 'cpp') return 'main.cpp';
  return 'main.c';
}

export function getDefaultTemplateForLanguage(language: CompilerLanguage): CodeTemplate {
  return (
    COMPILER_TEMPLATES.find((t) => t.language === language && t.category === 'Starter') ||
    COMPILER_TEMPLATES.find((t) => t.language === language) ||
    COMPILER_TEMPLATES[0]
  );
}

export function getDefaultNotebookCells(): NotebookCellData[] {
  return [
    {
      id: 'cell-code-1',
      type: 'code',
      content: `print("Hello, World!")`,
      status: 'idle',
    },
  ];
}

/**
 * Detect whether a stored project file is untouched legacy demo bloat from earlier versions
 * so we can replace it with clean Hello World while preserving genuine user-written code.
 */
function isUntouchedLegacyDemoCode(code: string): boolean {
  const trimmed = code.trim();
  if (
    trimmed.includes('# 1. Create the Product Sales DataFrame') &&
    trimmed.includes('# 2. Plot Product vs Sales Bar Chart')
  ) {
    return true;
  }
  if (
    trimmed.includes('C++20 STL Vector & Algorithms Demo') &&
    trimmed.includes('std::accumulate(nums.begin(), nums.end(), 0LL)')
  ) {
    return true;
  }
  if (
    trimmed.includes('C17 Standard Library Demo') &&
    trimmed.includes('Student #%d Score: %d')
  ) {
    return true;
  }
  return false;
}

export function loadCompilerProjects(): CompilerProject[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let migrated = false;
        const cleaned = parsed.map((proj: CompilerProject) => {
          const updatedFiles = (proj.files || [])
            .filter((f) => {
              // Remove automatically generated demo bloat files from the default project
              if (
                proj.id === 'proj-python-default' &&
                (f.name === 'helpers.py' || f.name === 'sales_sample.csv') &&
                (f.content.includes('def summarize_series') ||
                  f.content.includes('Product,Region,Sales,Quantity'))
              ) {
                migrated = true;
                return false;
              }
              return true;
            })
            .map((f) => {
              if (isUntouchedLegacyDemoCode(f.content)) {
                migrated = true;
                return {
                  ...f,
                  content: MINIMAL_HELLO_WORLD[proj.language] || MINIMAL_HELLO_WORLD.python,
                };
              }
              return f;
            });

          return {
            ...proj,
            name:
              proj.id === 'proj-python-default' && proj.name === 'Data Science & Plotting'
                ? 'Python Workspace'
                : proj.name,
            files:
              updatedFiles.length > 0
                ? updatedFiles
                : [
                    {
                      name: getDefaultFileName(proj.language),
                      content: MINIMAL_HELLO_WORLD[proj.language] || MINIMAL_HELLO_WORLD.python,
                      updatedAt: Date.now(),
                    },
                  ],
          };
        });

        if (migrated) {
          saveCompilerProjects(cleaned);
        }
        return cleaned;
      }
    }
  } catch {
    // Ignore parse error
  }

  const legacyLang = (localStorage.getItem('compiler_lang') as CompilerLanguage) || 'python';
  const legacyCode = localStorage.getItem('compiler_code');
  const now = Date.now();

  const defaultProjects: CompilerProject[] = [
    {
      id: 'proj-python-default',
      name: 'Python Workspace',
      language: 'python',
      activeFileName: 'main.py',
      stdin: '',
      files: [
        {
          name: 'main.py',
          content:
            legacyLang === 'python' && legacyCode && !isUntouchedLegacyDemoCode(legacyCode)
              ? legacyCode
              : MINIMAL_HELLO_WORLD.python,
          updatedAt: now,
        },
      ],
      notebookCells: getDefaultNotebookCells(),
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj-cpp-default',
      name: 'C++ Workspace',
      language: 'cpp',
      activeFileName: 'main.cpp',
      stdin: '',
      files: [
        {
          name: 'main.cpp',
          content:
            legacyLang === 'cpp' && legacyCode && !isUntouchedLegacyDemoCode(legacyCode)
              ? legacyCode
              : MINIMAL_HELLO_WORLD.cpp,
          updatedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'proj-c-default',
      name: 'C Workspace',
      language: 'c',
      activeFileName: 'main.c',
      stdin: '',
      files: [
        {
          name: 'main.c',
          content:
            legacyLang === 'c' && legacyCode && !isUntouchedLegacyDemoCode(legacyCode)
              ? legacyCode
              : MINIMAL_HELLO_WORLD.c,
          updatedAt: now,
        },
      ],
      createdAt: now,
      updatedAt: now,
    },
  ];

  saveCompilerProjects(defaultProjects);
  return defaultProjects;
}

/**
 * Persist projects to both localStorage (synchronous fast load) and IndexedDB (large datasets)
 */
export function saveCompilerProjects(projects: CompilerProject[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore quota errors on localStorage
  }

  // Mirror to IndexedDB asynchronously for resilience with larger uploaded files
  if (typeof indexedDB !== 'undefined') {
    try {
      const req = indexedDB.open(IDB_PROJECTS_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_PROJECTS_STORE)) {
          db.createObjectStore(IDB_PROJECTS_STORE);
        }
      };
      req.onsuccess = () => {
        try {
          const db = req.result;
          const tx = db.transaction(IDB_PROJECTS_STORE, 'readwrite');
          tx.objectStore(IDB_PROJECTS_STORE).put(projects, 'all_projects');
          tx.oncomplete = () => db.close();
          tx.onerror = () => db.close();
        } catch {}
      };
    } catch {}
  }
}

/**
 * Save larger dataset files to Origin Private File System (OPFS) when supported
 */
export async function saveDatasetToOpfs(fileName: string, content: string | ArrayBuffer): Promise<boolean> {
  try {
    if (typeof navigator === 'undefined' || !navigator.storage || !(navigator.storage as any).getDirectory) {
      return false;
    }
    const root = await (navigator.storage as any).getDirectory();
    const dir = await root.getDirectoryHandle('tooltrack_datasets', { create: true });
    const fileHandle = await dir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(content);
    await writable.close();
    return true;
  } catch {
    return false;
  }
}

export function getActiveProjectId(projects: CompilerProject[]): string {
  try {
    const savedId = localStorage.getItem(ACTIVE_PROJECT_ID_KEY);
    if (savedId && projects.some((p) => p.id === savedId)) {
      return savedId;
    }
  } catch {
    // Ignore
  }
  return projects[0]?.id || 'proj-python-default';
}

export function setActiveProjectId(projectId: string): void {
  try {
    localStorage.setItem(ACTIVE_PROJECT_ID_KEY, projectId);
  } catch {
    // Ignore
  }
}

export function saveLanguageDraft(language: CompilerLanguage, code: string, stdin: string): void {
  try {
    localStorage.setItem(
      `${LANGUAGE_DRAFT_KEY_PREFIX}${language}`,
      JSON.stringify({ code, stdin, updatedAt: Date.now() })
    );
  } catch {
    // Ignore
  }
}

export function loadLanguageDraft(language: CompilerLanguage): { code: string; stdin: string } | null {
  try {
    const raw = localStorage.getItem(`${LANGUAGE_DRAFT_KEY_PREFIX}${language}`);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function exportProjectAsZip(project: CompilerProject): Promise<Blob> {
  const zip = new JSZip();
  const folder = zip.folder(project.name.replace(/[^a-zA-Z0-9_-]/g, '_') || 'project') || zip;

  for (const file of project.files) {
    if (file.isBinary) {
      folder.file(file.name, file.content, { base64: true });
    } else {
      folder.file(file.name, file.content);
    }
  }

  if (project.stdin.trim()) {
    folder.file('stdin.txt', project.stdin);
  }

  if (project.notebookCells && project.notebookCells.length > 0 && project.language === 'python') {
    folder.file('notebook.ipynb', exportNotebookToIpynb(project.notebookCells));
  }

  return await zip.generateAsync({ type: 'blob' });
}

export function exportNotebookToIpynb(cells: NotebookCellData[]): string {
  const ipynb = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: {
        display_name: 'Python 3 (Pyodide)',
        language: 'python',
        name: 'python3',
      },
      language_info: {
        name: 'python',
        version: '3.12.0',
      },
    },
    cells: cells.map((cell) => ({
      id: cell.id,
      cell_type: cell.type,
      metadata: {},
      source: cell.content.split('\n').map((line, i, arr) => (i < arr.length - 1 ? `${line}\n` : line)),
      ...(cell.type === 'code'
        ? {
            execution_count: cell.executionCount || null,
            outputs: [
              ...(cell.stdout
                ? [
                    {
                      output_type: 'stream',
                      name: 'stdout',
                      text: cell.stdout.split('\n').map((l) => `${l}\n`),
                    },
                  ]
                : []),
              ...(cell.stderr
                ? [
                    {
                      output_type: 'stream',
                      name: 'stderr',
                      text: cell.stderr.split('\n').map((l) => `${l}\n`),
                    },
                  ]
                : []),
              ...(cell.plots || []).map((b64) => ({
                output_type: 'display_data',
                data: { 'image/png': b64 },
                metadata: {},
              })),
            ],
          }
        : {}),
    })),
  };
  return JSON.stringify(ipynb, null, 2);
}

export function parseIpynbToCells(jsonString: string): NotebookCellData[] {
  const parsed = JSON.parse(jsonString);
  if (!parsed || !Array.isArray(parsed.cells)) {
    throw new Error('Invalid .ipynb file structure.');
  }
  return parsed.cells.map((c: any, idx: number) => {
    const source = Array.isArray(c.source) ? c.source.join('') : String(c.source || '');
    return {
      id: c.id || `cell-imported-${Date.now()}-${idx}`,
      type: c.cell_type === 'markdown' ? 'markdown' : 'code',
      content: source,
      executionCount: c.execution_count ?? null,
      status: 'idle',
    };
  });
}
