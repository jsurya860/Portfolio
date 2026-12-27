# Review sheet: questions ec01 to ec40

These 40 questions are in `src/exam/bank-c.ts`. The site owner has reviewed them, and they are in use. If you edit a question there, this sheet does not change.

**How to review**

1. Answer part 1 without looking at part 2. For calculations, work them out on paper.
2. Compare your answers with part 2.
3. If you chose differently, or think two options could be right, note the id and the reason. That question must be fixed or dropped.

The options are in the file's order here. On the site they are shuffled.

## Part 1: questions

### ec01

Which TWO of these fit the whole-team approach?

**Select TWO options.**

- A. Testers help business representatives create suitable acceptance tests
- B. Developers leave all questions about quality to the testers in the team
- C. The team shares one workspace, which can be physical or virtual
- D. Testers choose the test automation approach without asking the developers
- E. Each task is reserved for one job title, whatever skills people have

### ec02

According to good testing practice, when should testers start reviewing a work product?

- A. Once it has been formally approved
- B. As soon as a draft is available
- C. When the code based on it is ready
- D. During the acceptance test level

### ec03

A project moves from a sequential model to short iterations that each deliver a working increment. Which change to testing should the team expect?

- A. More detailed test documentation in every iteration
- B. Dynamic testing only after the last iteration
- C. Fewer test levels, because each increment is small
- D. More regression testing, supported by automation

### ec04

A tester designs test cases from the written rules of a bus fare calculator, without looking at its code. Which kind of test technique is this?

- A. Black-box
- B. White-box
- C. Experience-based
- D. Static analysis

### ec05

A bus ticket costs Rs 100. Students with a valid card should get 20% off. A tester adds a valid student card, and the app still charges Rs 100. What should the defect report say?

- A. Expected: Rs 100 is charged. Actual: Rs 80 is charged.
- B. Expected: Rs 80 is charged. Actual: Rs 100 is charged.
- C. Expected: the discount works. Actual: the discount does not work.
- D. Expected: Rs 20 is charged. Actual: Rs 100 is charged.

### ec06

Stakeholders ranked four requirements (1 = most important): R1 is 3, R2 is 1, R3 is 4 and R4 is 2.

Test A covers R3, test B covers R2, test C covers R1 and test D covers R4. No test depends on another.

The team uses requirements-based prioritization. In which order should the tests run?

- A. A, C, D, B
- B. A, B, C, D
- C. C, B, A, D
- D. B, D, C, A

### ec07

In which situation may the whole-team approach NOT be appropriate?

- A. When team members bring very different skills to the project
- B. When the team works in short iterations with frequent releases
- C. When a high level of test independence is needed
- D. When developers write some of the automated tests themselves

### ec08

A start-up has four weeks and a small budget to release a food delivery app. The test lead therefore limits regression testing to the most used features. Which contextual factor shaped this decision?

- A. Project constraints
- B. Business domain
- C. Skills of the team members
- D. Organizational policies

### ec09

A tester with strong technical skills joins a project for loan software. They find it hard to follow bank staff who explain how loans should work. Which skill should they build first?

- A. Technical knowledge
- B. Domain knowledge
- C. Test automation
- D. Attention to detail

### ec10

Why should each test level have its own specific test objectives?

- A. To let each level use a different test management tool
- B. To allow the team to leave out acceptance testing
- C. To make sure a different company runs each level
- D. To test thoroughly without repeating the same work

### ec11

A project follows a sequential development model. What do testers typically do in its early phases?

- A. Run system tests on the first builds
- B. Automate regression tests for each increment
- C. Review requirements and start designing tests
- D. Hold exploratory test sessions with real users

### ec12

A company is introducing DevOps. Which TWO challenges should it expect?

**Select TWO options.**

- A. CI/CD tools have to be introduced and maintained
- B. Feedback on the quality of new code takes longer to arrive
- C. Test automation needs extra resources to set up
- D. Manual testing from the user’s point of view must stop
- E. The risk of regression grows because builds are more frequent

### ec13

Which of these is normally NOT suitable for static testing?

- A. A signed contract with a software supplier
- B. Executable code from a third party
- C. A test charter for an exploratory session
- D. An item in the product backlog

### ec14

Why can white-box test cases only be created after the test object has been designed or implemented?

- A. They are based on its internal structure
- B. They are based on the experience of the tester
- C. They need to be approved by the end users
- D. They check only how quickly the software responds

### ec15

A team measures whether a ticket booking service still answers within two seconds under heavy load. In which testing quadrant does this performance test belong?

- A. Q1: technology facing, supports the team
- B. Q2: business facing, supports the team
- C. Q3: business facing, critiques the product
- D. Q4: technology facing, critiques the product

### ec16

All members of a team work in the same office. They want to see the current test progress at a glance, at any time of day. Which way of communicating suits them best?

- A. A formal test report at the end of the project
- B. A monthly meeting with all stakeholders
- C. A dashboard with the latest results
- D. A private email to the test manager

### ec17

A team wants to repeat a test from three weeks ago with exactly the same versions of the software, test data and test scripts. How does configuration management help?

- A. It decides which defects should be fixed first
- B. It lets the team go back to the earlier baseline
- C. It estimates how long the repeated test will take
- D. It explains why the first test run failed

### ec18

A tester writes this defect report:

Title: Electricity bill payment fails  
Environment: app 5.1, Android 14, test server  
Expected result: payment is confirmed and the balance falls by Rs 850  
Actual result: “Payment failed” is shown, but the balance still falls by Rs 850  
Severity: high. Priority: high. Status: open

The developer cannot reproduce the failure. Which missing information would help most?

- A. The app and Android versions used for the test
- B. The amount that should have been deducted
- C. The name of the developer who wrote the code
- D. The steps and test data that led to the failure

### ec19

Four tests cover these features:

Test A: F1, F2, F3  
Test B: F1, F2, F3, F4, F5  
Test C: F6  
Test D: F2, F3, F4, F5

The team runs the tests with the highest total coverage first. No test depends on another. What is the order?

- A. B, D, A, C
- B. B, C, D, A
- C. C, A, D, B
- D. A, B, C, D

### ec20

A team spent 43, 30, 36 and 39 hours on testing in its last four iterations, in that order. It estimates the next iteration as the average of the last three. What is the estimate?

- A. 36 hours
- B. 37 hours
- C. 35 hours
- D. 39 hours

### ec21

Which statement about test-first approaches is correct?

- A. In TDD, tests are written after the code has been refactored
- B. In ATDD, tests are derived from acceptance criteria
- C. In BDD, tests are written so that only developers can read them
- D. In ATDD, tests are written after the user story is implemented

### ec22

A team has used equivalence partitioning and branch testing on a booking module. An experienced tester suggests adding error guessing. What is the best reason to agree?

- A. It makes the results independent of the tester’s skills
- B. It guarantees that every branch of the module is covered
- C. It replaces the tests that were designed from the specification
- D. It may find defects that the other two techniques missed

### ec23

A usability checklist for a mobile wallet has grown to 90 items. Many of them have not found a defect for a year. Which TWO changes follow good practice?

**Select TWO options.**

- A. Remove items that no longer find defects
- B. Add checks that a tool already runs on every build
- C. Merge the items into five general questions about quality
- D. Add items based on severe defects found recently
- E. Leave the list as it is, so that results stay comparable

### ec24

The test environment for a payment system has been approved for testing and is now a baseline. Which TWO statements are correct?

**Select TWO options.**

- A. It cannot be changed again until the project has ended
- B. Changes to it must go through formal change control
- C. Testers may change it freely if they inform the team afterwards
- D. The versions of its components are on record
- E. The test scripts used with it no longer need version control

### ec25

A payment fails during a test. Which TWO of the activities that follow are debugging, not testing?

**Select TWO options.**

- A. Running the failed test again after the fix
- B. Finding the faulty line that caused the failure
- C. Checking that other payment types still work after the fix
- D. Correcting the faulty line of code
- E. Designing more test cases for failed payments

### ec26

A company builds a ticketing app for bus passengers. It cannot afford to involve real passengers throughout the project. How does testing help in this situation?

- A. Testers keep passengers’ needs in view during development
- B. Testers fix the defects that passengers would otherwise report
- C. Testing proves that passengers will accept the finished app
- D. Testing removes the need for acceptance testing before release

### ec27

In a ticket app, the largest number of seats should be 60, but a tired developer types 50. On a bus with more than 50 seats, some seats could not be sold. The company’s largest bus has 45 seats. Which TWO statements are correct?

**Select TWO options.**

- A. The value 50 in the code is a failure
- B. The developer’s typing mistake is an error
- C. There is no defect, because no passenger is affected
- D. The value 50 in the code is a defect, even if nobody sees a problem
- E. The developer’s tiredness is a defect in the development process

### ec28

The full decision table for a loan application has 8 columns. Three of them contain combinations of conditions that can never happen. The existing tests cover 4 different feasible columns. What decision table coverage do they achieve?

- A. 50%
- B. 63%
- C. 80%
- D. 100%

### ec29

An online order has these transitions:

New –pay→ Paid  
New –cancel→ Cancelled  
Paid –ship→ Shipped  
Paid –cancel→ Cancelled  
Shipped –deliver→ Delivered

Every test starts in New. Nothing can happen after Delivered or Cancelled. What is the minimum number of tests for 100% valid transitions coverage?

- A. 2
- B. 3
- C. 4
- D. 5

### ec30

User story: “As a wallet user, I want to send money, so that I can pay my friends.”

Acceptance criteria:  
1. One transfer is from Rs 10 to Rs 25,000.  
2. The sender’s balance must cover the amount.

The team already has these test cases:  
T1: balance Rs 1,000, send Rs 500. Sent, and the new balance is Rs 500.  
T2: balance Rs 30,000, send Rs 25,001. Refused.  
T3: balance Rs 200, send Rs 300. Refused.

Which test case should be added next?

- A. Balance Rs 100, send Rs 150. Refused.
- B. Balance Rs 1,000, send Rs 5. Refused.
- C. Balance Rs 2,000, send Rs 800. Sent, new balance Rs 1,200.
- D. Balance Rs 1,000, send Rs 500 next Friday. Sent on Friday.

### ec31

User story: “As a gym member, I want to book a class in the app, so that my place is kept.”

Acceptance criteria:  
1. Each class has 20 places.  
2. A member can book the same class only once.

The team uses ATDD. Which test case should it write first?

- A. No places are left. The booking is refused.
- B. The member already has a place. A second booking is refused.
- C. 500 members book at once. The app answers in two seconds.
- D. Two places are left. The booking succeeds and one is left.

### ec32

User story: “As a student, I want cheaper bus tickets, so that I can afford to travel.”

Acceptance criteria:  
1. A valid student card gives 30% off.  
2. There is no discount on express buses.

The normal fare is Rs 200 on every bus. Which test case matches the acceptance criteria?

- A. Valid card, express bus. The student pays Rs 200.
- B. Valid card, local bus. The student pays Rs 60.
- C. Expired card, local bus. The student pays Rs 140.
- D. Valid card, express bus. The student pays Rs 140.

### ec33

User story: “As a customer, I want to cancel an order, so that I get my money back.”

Acceptance criteria:  
1. An order can be cancelled only before it is packed.  
2. For card payments, a fee of Rs 50 is taken from the refund.  
3. Wallet payments are refunded in full.

Every order costs Rs 500. Which set of test cases covers all the criteria correctly, without repeating itself?

- A. Not packed, card: Rs 450 back. Not packed, wallet: Rs 500 back. Not packed, card, second customer: Rs 450 back.
- B. Not packed, card: Rs 500 back. Not packed, wallet: Rs 500 back. Packed, card: cancellation refused.
- C. Not packed, card: Rs 450 back. Not packed, wallet: Rs 500 back. Packed, card: cancellation refused.
- D. Not packed, card: Rs 450 back. Packed, wallet: Rs 500 back. Packed, card: cancellation refused.

### ec34

Which activity is a typical contribution of a tester to release planning?

- A. Helping to write testable user stories and acceptance criteria
- B. Breaking down user stories into testing tasks for the iteration
- C. Fixing the defects that were left from the previous release
- D. Approving the budget for the whole project

### ec35

In the test pyramid, which TWO statements describe tests in the bottom layer, compared with tests at the top?

**Select TWO options.**

- A. They take longer to run
- B. They run in more isolation
- C. They are needed in smaller numbers
- D. Each one checks less functionality
- E. They need more of the system to be in place

### ec36

Which statement about risk is correct?

- A. Its likelihood can be any value from zero to one, including both
- B. Its impact describes how often it is expected to happen
- C. Its level depends on its likelihood, and not on its impact
- D. Its likelihood is greater than zero and less than one

### ec37

Product risk analysis for a wallet app rates money transfers as the highest risk and changing the profile picture as the lowest. How should this influence testing?

- A. Give both features the same amount of testing
- B. Test money transfers earlier and more thoroughly
- C. Leave money transfers until the end of testing
- D. Test only the features that were not rated

### ec38

A product risk says that a bus app may calculate wrong fares. Which TWO actions mitigate this risk by testing?

**Select TWO options.**

- A. Agree to live with wrong fares on routes that few people use
- B. Review the fare rules before the code is written
- C. Take out insurance against claims from passengers
- D. Assign a tester who has worked on fare systems before
- E. Prepare a printed fare list in case the app gives wrong fares

### ec39

Which of these is a product quality metric?

- A. Mean time to failure
- B. Test execution time
- C. Residual risk level
- D. Defect detection percentage

### ec40

In a staff portal, reports with more than 1,000 rows are exported as an empty PDF. Smaller reports are exported correctly. Which title is best for the defect report?

- A. PDF export does not work
- B. The report module was badly programmed
- C. PDF is empty for reports over 1,000 rows
- D. Please allow PDF export of more than 1,000 rows

## Part 2: answers

### ec01: A and C

LO 1.5.2, K1, Foundation

In the whole-team approach, people share a workspace, work together closely and are all responsible for quality.

- A. Right. Testers work closely with the business and share their testing knowledge.
- B. Wrong. Everyone in the team is responsible for quality.
- C. Right. A shared workspace makes communication easier.
- D. Wrong. Testers and developers agree on the automation approach together.
- E. Wrong. Anyone with the right knowledge and skills can do a task.

### ec02: B

LO 2.1.2, K1, Foundation

In every software development lifecycle, testers should be involved in reviewing work products as soon as drafts exist.

- A. Wrong. Waiting for approval means defects are found later, when they cost more to fix.
- B. Right. Reviewing drafts finds defects early and supports shift left.
- C. Wrong. By then, defects in the work product may already be in the code.
- D. Wrong. This is the latest of these moments, not the earliest.

### ec03: D

LO 2.1.1, K2, Foundation

Frequent increments need fast feedback and a lot of regression testing, which automation makes practical.

- A. Wrong. Lightweight documentation is usual when changes are frequent.
- B. Wrong. Late dynamic testing is typical of sequential models.
- C. Wrong. All test levels may be performed in each iteration.
- D. Right. Each new increment can break what already works.

### ec04: A

LO 4.1.1, K2, Foundation

Black-box techniques are based on an analysis of the specified behaviour, without reference to the internal structure.

- A. Right. The test cases come from the specified behaviour, not from the code.
- B. Wrong. White-box techniques are based on the internal structure, such as the code.
- C. Wrong. These rely on what the tester knows from experience, not on written rules.
- D. Wrong. This examines work products without running the software. It is not a way to design test cases.

### ec05: B

LO 5.5.1, K3, Foundation

The expected result comes from the rule: Rs 100 − 20% = Rs 80. The actual result is what the app did: it charged Rs 100.

- A. Wrong. The two results are swapped.
- B. Right. Rs 100 less 20% is Rs 80, but the app charged Rs 100.
- C. Wrong. Too vague: a developer cannot tell which amounts were seen.
- D. Wrong. Rs 20 is the size of the discount, not the price to pay.

### ec06: D

LO 5.1.5, K3, Foundation

Replace each test with the priority of its requirement: A = 4, B = 1, C = 3, D = 2. From most to least important, the order is B, D, C, A.

- A. Wrong. This runs the least important requirement first.
- B. Wrong. This follows the names of the tests, not the priorities.
- C. Wrong. This follows the numbers R1 to R4, not their priorities.
- D. Right. This follows the priorities 1, 2, 3, 4.

### ec07: C

LO 1.5.2, K1, Foundation

The whole-team approach brings testers close to the rest of the team, so it may not suit work that needs highly independent testing.

- A. Wrong. Using different skills together is a strength of this approach.
- B. Wrong. Short iterations suit this approach well. It comes from Extreme Programming.
- C. Right. Safety-critical work, for example, may need testers who are independent of the team.
- D. Wrong. Anyone with the right skills can do a task, so this fits the approach.

### ec08: A

LO 1.4.2, K2, Foundation

Scope, time, budget and resources are project constraints. They influence how much testing is done and where it is focused.

- A. Right. Time and budget are project constraints.
- B. Wrong. Nothing here is about the risks or legal rules of food delivery.
- C. Wrong. The scenario says nothing about what the team knows.
- D. Wrong. The decision follows from time and money, not from a company policy.

### ec09: B

LO 1.5.1, K2, Foundation

Domain knowledge lets a tester understand end users and business representatives and communicate with them.

- A. Wrong. The tester is already strong here.
- B. Right. It helps testers understand and talk to business representatives.
- C. Wrong. Automating tests does not explain how loans work.
- D. Wrong. Being careful helps to find defects, but does not teach the language of banking.

### ec10: D

LO 2.1.2, K1, Foundation

When each test level has different objectives, testing as a whole is comprehensive and the levels do not duplicate each other.

- A. Wrong. The choice of tools is not the reason for having different objectives.
- B. Wrong. Different objectives are not a reason to drop a level.
- C. Wrong. Test levels do not have to be run by different companies.
- D. Right. Different objectives make testing comprehensive and avoid redundancy.

### ec11: C

LO 2.1.1, K2, Foundation

In sequential models the code is usually created late, so testers begin with requirement reviews, test analysis and test design.

- A. Wrong. Executable code usually arrives in the later phases.
- B. Wrong. Regular increments belong to iterative and incremental models.
- C. Right. This work does not need any code.
- D. Wrong. There is usually no running software to explore yet.

### ec12: A and C

LO 2.1.4, K2, Foundation

DevOps gives faster feedback, but the company must set up the pipeline, look after CI/CD tools and invest in test automation.

- A. Right. The tools for the delivery pipeline need continuing work.
- B. Wrong. Fast feedback is a benefit of DevOps.
- C. Right. Automation costs effort and can be difficult to establish.
- D. Wrong. Manual testing is still needed, especially from the user’s perspective.
- E. Wrong. Large-scale automated regression tests reduce this risk.

### ec13: B

LO 3.1.1, K1, Foundation

Almost any work product that people can read can be reviewed. Third-party executable code is hard to interpret, and there may be legal reasons not to analyse it.

- A. Wrong. People can read and understand a contract, so it can be reviewed.
- B. Right. People cannot easily read it, and analysing it with tools may be illegal.
- C. Wrong. A test charter is a readable work product and can be reviewed.
- D. Wrong. Backlog items can be reviewed like other requirements.

### ec14: A

LO 4.1.1, K2, Foundation

White-box techniques analyse the internal structure and processing of the test object, so that structure has to exist first.

- A. Right. The structure must exist before tests can be derived from it.
- B. Wrong. That describes experience-based techniques.
- C. Wrong. White-box testing does not depend on user approval.
- D. Wrong. Response time is a non-functional characteristic, not the basis of white-box techniques.

### ec15: D

LO 5.1.7, K2, Foundation

A performance test is a non-functional test. It measures the product against a technical expectation, so it belongs in Q4.

- A. Wrong. Q1 contains component tests and component integration tests.
- B. Wrong. Q2 contains functional tests, examples and user story tests.
- C. Wrong. Q3 contains exploratory, usability and user acceptance testing.
- D. Right. Q4 contains smoke tests and non-functional tests, except usability tests.

### ec16: C

LO 5.3.3, K2, Foundation

Dashboards, such as task boards, burn-down charts and CI/CD dashboards, show the current status to everyone at any time.

- A. Wrong. It comes too late to show current progress.
- B. Wrong. Once a month is not at any time.
- C. Right. It is always available and shows the current status.
- D. Wrong. The rest of the team would not see it.

### ec17: B

LO 5.4.1, K2, Foundation

Configuration management records versions and baselines. Returning to a previous baseline makes it possible to reproduce earlier test results.

- A. Wrong. Setting priorities is part of defect management.
- B. Right. A baseline records the versions that belonged together at that time.
- C. Wrong. Estimation is part of test planning.
- D. Wrong. Finding the cause of a failure is debugging.

### ec18: D

LO 5.5.1, K3, Foundation

The report has a title, environment, expected and actual results, severity, priority and status. It does not say how to reproduce the failure.

- A. Wrong. The report already gives the environment.
- B. Wrong. The expected result already gives it.
- C. Wrong. This does not help to reproduce the failure, and it invites blame.
- D. Right. Without them, the developer has to guess how to trigger it.

### ec19: A

LO 5.1.5, K3, Foundation

Count the features for each test: A = 3, B = 5, C = 1, D = 4. From highest to lowest, the order is B, D, A, C.

- A. Right. The totals are 5, 4, 3 and 1.
- B. Wrong. This puts C second because it adds a new feature. That is additional coverage, not total coverage.
- C. Wrong. This runs the lowest coverage first.
- D. Wrong. This follows the names of the tests.

### ec20: C

LO 5.1.4, K3, Foundation

Use only the last three iterations: 30 + 36 + 39 = 105, and 105 / 3 = 35 hours. This technique is called extrapolation.

- A. Wrong. This is the middle value of the last three, not their average.
- B. Wrong. This is the average of all four iterations.
- C. Right. (30 + 36 + 39) / 3 = 35.
- D. Wrong. This is only the most recent iteration.

### ec21: B

LO 2.1.3, K1, Exam level

TDD, ATDD and BDD all define tests before the code. ATDD derives them from acceptance criteria.

- A. Wrong. In TDD, tests come first, then the code, then refactoring.
- B. Right. This is how ATDD guides development.
- C. Wrong. BDD uses simple natural language that stakeholders can understand.
- D. Wrong. In ATDD, tests are written before that part of the software is developed.

### ec22: D

LO 4.1.1, K2, Exam level

Experience-based techniques can detect defects that black-box and white-box techniques miss, so the three categories complement each other.

- A. Wrong. The opposite is true: experience-based techniques depend heavily on the tester’s skills.
- B. Wrong. Error guessing gives no such guarantee. Branch testing measures branch coverage.
- C. Wrong. Experience-based techniques complement black-box techniques and do not replace them.
- D. Right. Experience can point to problems that neither the specification nor the code shows.

### ec23: A and D

LO 4.4.3, K2, Exam level

Checklists should be updated regularly from defect analysis and kept to a practical length.

- A. Right. Old items become less effective, and a checklist should not get too long.
- B. Wrong. Checklists should not contain items that can be checked automatically.
- C. Wrong. Items that are too general cannot be checked directly.
- D. Right. Checklists should be updated from defect analysis.
- E. Wrong. A checklist that is never updated loses its effect.

### ec24: B and D

LO 5.4.1, K2, Exam level

A test environment is a complex configuration item. Its components and versions are recorded, and after approval it changes only through a formal process.

- A. Wrong. It can be changed, but only through change control.
- B. Right. This is what becoming a baseline means.
- C. Wrong. Telling people afterwards is not formal change control.
- D. Right. For a complex item, its parts, their relationships and versions are recorded.
- E. Wrong. Test scripts are configuration items too.

### ec25: B and D

LO 1.1.2, K2, Foundation

Testing can trigger a failure. Debugging then reproduces it, finds its cause and fixes it.

- A. Wrong. This is confirmation testing.
- B. Right. Finding the cause of a failure is diagnosis, a part of debugging.
- C. Wrong. This is regression testing.
- D. Right. Fixing the defect is part of debugging.
- E. Wrong. This is test design.

### ec26: A

LO 1.2.1, K2, Foundation

Testers make sure that users’ needs are considered throughout development, even when the users themselves cannot take part.

- A. Right. Testing gives users indirect representation in the project.
- B. Wrong. Fixing defects is debugging, which is not a testing activity.
- C. Wrong. Testing cannot prove that users will accept the app.
- D. Wrong. Acceptance testing is still needed.

### ec27: B and D

LO 1.2.3, K2, Challenge

The mistake (error) put the wrong value in the code (defect). It causes a failure only if a bus with more than 50 seats is used.

- A. Wrong. It is a defect. A failure is something the system does wrong when it runs.
- B. Right. An error is a human mistake, and it can produce a defect.
- C. Wrong. A defect exists even if it never causes a failure.
- D. Right. Some defects only cause a failure in specific circumstances, or never do.
- E. Wrong. Tiredness is a reason for the error. A defect is a flaw in a work product.

### ec28: C

LO 4.2.3, K3, Foundation

Only feasible columns count: 8 − 3 = 5. Coverage is 4 / 5 = 80%.

- A. Wrong. This divides by all 8 columns (4 / 8), including the infeasible ones.
- B. Wrong. This is the share of columns that are feasible (5 / 8), not the coverage.
- C. Right. 4 covered columns / 5 feasible columns = 80%.
- D. Wrong. One feasible column has not been covered yet.

### ec29: B

LO 4.2.4, K3, Exam level

Three transitions lead to an end state, and a test stops there, so at least three tests are needed. These three cover all five transitions: pay, ship, deliver; pay, cancel; and cancel.

- A. Wrong. Two tests can visit all the states, but not use all the transitions.
- B. Right. Each of the three different routes to an end state needs its own test.
- C. Wrong. This is one test more than needed.
- D. Wrong. This counts one test per transition, but one test can cover several.

### ec30: B

LO 4.5.3, K3, Challenge

Test cases must cover the whole story, not repeat each other and not go beyond the story. Only the lower limit in criterion 1 is still untested.

- A. Wrong. T3 already covers a balance that is too low.
- B. Right. No test case checks the lower limit of Rs 10 yet.
- C. Wrong. T1 already covers a normal transfer.
- D. Wrong. The story does not mention scheduled transfers.

### ec31: D

LO 4.5.3, K3, Foundation

In ATDD, the first test cases are typically positive. Negative test cases follow, and then non-functional quality characteristics.

- A. Wrong. This is a negative test case, which comes after the positive ones.
- B. Wrong. This is also a negative test case.
- C. Wrong. Non-functional characteristics are covered last.
- D. Right. This confirms the normal behaviour, without errors or exceptions.

### ec32: A

LO 4.5.3, K3, Exam level

With a valid card on a local bus, the fare is Rs 200 − 30% = Rs 140. In every other case it is Rs 200.

- A. Right. Express buses have no discount, so the full fare applies.
- B. Wrong. Rs 60 is the discount. The student should pay Rs 140.
- C. Wrong. An expired card is not valid, so the fare is Rs 200.
- D. Wrong. This ignores criterion 2.

### ec33: C

LO 4.5.3, K3, Challenge

Three cases are enough: a card refund of Rs 500 − Rs 50 = Rs 450, a full wallet refund of Rs 500, and a packed order that cannot be cancelled.

- A. Wrong. The third case repeats the first, and nothing tests a packed order.
- B. Wrong. The card refund is wrong: the fee of Rs 50 is missing.
- C. Right. Each case tests something different, and all three criteria are covered.
- D. Wrong. A packed order cannot be cancelled, so the wallet refund is wrong.

### ec34: A

LO 5.1.2, K1, Foundation

In release planning, testers help to write testable user stories and acceptance criteria, analyse risks, estimate test effort and determine the test approach.

- A. Right. Testers do this when a release is planned.
- B. Wrong. This belongs to iteration planning.
- C. Wrong. Fixing defects is development work.
- D. Wrong. This is a management decision.

### ec35: B and D

LO 5.1.6, K1, Exam level

Tests in the bottom layer are small, isolated and fast. Going up the pyramid, tests check more, run more slowly and depend on more of the system.

- A. Wrong. Tests in the bottom layer are fast.
- B. Right. They depend less on other parts of the system.
- C. Wrong. Many are needed, because each one covers little.
- D. Right. They are small and check a small piece of functionality.
- E. Wrong. This describes end-to-end tests at the top.

### ec36: D

LO 5.2.1, K1, Challenge

A risk is a potential event, so its likelihood lies between zero and one without reaching either. Likelihood and impact together express the risk level.

- A. Wrong. An event with a likelihood of zero cannot happen, and one with a likelihood of one is certain. Neither is a risk.
- B. Wrong. Impact describes the consequences. How probable it is belongs to likelihood.
- C. Wrong. Both factors together express the risk level.
- D. Right. A risk is a potential event: possible, but not certain.

### ec37: B

LO 5.2.3, K2, Foundation

The results of product risk analysis are used to decide the scope and depth of testing, and to prioritise it so that critical defects are found early.

- A. Wrong. This ignores the results of the risk analysis.
- B. Right. High-risk areas are tested first and in more depth.
- C. Wrong. Critical defects should be found as early as possible.
- D. Wrong. Rating the risks shows where testing is needed. It does not replace it.

### ec38: B and D

LO 5.2.4, K2, Exam level

Mitigation by testing includes reviews, suitable test techniques and coverage, and testers with the right experience. Acceptance, transfer and contingency plans are other responses to risk.

- A. Wrong. This is risk acceptance.
- B. Right. Reviews and static analysis can reduce the risk level.
- C. Wrong. This is risk transfer.
- D. Right. Choosing testers with the right experience is a way to mitigate risk.
- E. Wrong. This is a contingency plan.

### ec39: A

LO 5.3.1, K1, Challenge

Product quality metrics describe the product itself, for example its availability, response time and mean time to failure.

- A. Right. It measures how reliable the product itself is.
- B. Wrong. This is a test progress metric.
- C. Wrong. This is a risk metric.
- D. Wrong. This is a defect metric.

### ec40: C

LO 5.5.1, K3, Foundation

A good title is a short summary of the anomaly. It names the failure and the condition that triggers it.

- A. Wrong. This is too general: smaller reports are exported correctly.
- B. Wrong. This blames people and does not describe the failure.
- C. Right. It says briefly what goes wrong and when.
- D. Wrong. This reads like a request for a new feature, not a failure.
