
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"

        AWS_REGION = 'ap-southeast-2'
        AWS_ACCOUNT_ID = '314832971986'

        ECR_REGISTRY = '314832971986.dkr.ecr.ap-southeast-2.amazonaws.com'
        ECR_REPOSITORY = 'department-service'

        EKS_CLUSTER = 'employee-management-eks'
        K8S_NAMESPACE = 'default'
        K8S_DEPLOYMENT = 'department-service'
        K8S_CONTAINER = 'department-service'

        GITOPS_MANIFEST = 'k8s/department-deployment.yaml'
        GITHUB_REPOSITORY = 'https://github.com/suralaaravind5-rgb/employee-management-devops.git'
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Department service source code checked out from GitHub.'
                sh '''
                    echo "========== SOURCE CONTROL =========="
                    git branch --show-current
                    git log -1 --oneline
                '''
            }
        }

        stage('Build and Test') {
            steps {
                dir('department-service') {
                    sh '''
                        set -eu

                        echo "========== BUILD DEPARTMENT SERVICE =========="

                        chmod +x gradlew

                        ./gradlew clean build \
                            --no-daemon \
                            --max-workers=1

                        echo "Department service build successful!"
                    '''
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                dir('department-service') {
                    withSonarQubeEnv('SonarQube') {
                        sh '''
                            set -eu

                            echo "========== SONARQUBE ANALYSIS =========="

                            ./gradlew sonar \
                                --no-daemon \
                                --max-workers=1

                            echo "SonarQube analysis completed!"
                        '''
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Docker Build') {
            steps {
                dir('department-service') {
                    sh '''
                        set -eu

                        echo "========== BUILD DOCKER IMAGE =========="

                        docker build \
                            -t ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER} .

                        echo "Docker image built successfully!"
                    '''
                }
            }
        }

        stage('Trivy Image Scan') {
            steps {
                withEnv(['TMPDIR=/var/cache/trivy-tmp']) {
                    sh '''
                        set -eu

                        echo "========== TRIVY SECURITY SCAN =========="

                        mkdir -p "$TMPDIR"

                        if [ ! -w "$TMPDIR" ]; then
                            echo "ERROR: Trivy temporary directory is not writable"
                            exit 1
                        fi

                        df -h "$TMPDIR"

                        trivy image \
                            --scanners vuln \
                            --severity HIGH,CRITICAL \
                            --exit-code 1 \
                            ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}

                        echo "Trivy scan completed successfully!"
                    '''
                }
            }
        }

        stage('Push Image to Amazon ECR') {
            steps {
                sh '''
                    set -eu

                    echo "========== ECR LOGIN =========="

                    aws ecr get-login-password \
                        --region ${AWS_REGION} | \
                        docker login \
                        --username AWS \
                        --password-stdin ${ECR_REGISTRY}

                    echo "========== PUSH IMAGE TO ECR =========="

                    docker push \
                        ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}

                    echo "Department image pushed successfully!"
                '''
            }
        }

        stage('Update GitOps Manifest') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'github-token',
                        variable: 'GITHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set -eu

                        echo "========== CONFIGURE GIT =========="

                        git config user.name "jenkins"
                        git config user.email "jenkins@users.noreply.github.com"

                        # Ignore Linux executable permission changes
                        git config core.filemode false

                        echo "========== FETCH LATEST MAIN =========="

                        git fetch origin main

                        # Start from the latest remote main branch
                        git checkout -B main origin/main

                        echo "========== VERIFY GITOPS MANIFEST =========="

                        if [ ! -f "${GITOPS_MANIFEST}" ]; then
                            echo "ERROR: GitOps manifest not found: ${GITOPS_MANIFEST}"
                            exit 1
                        fi

                        cat "${GITOPS_MANIFEST}"

                        echo "========== UPDATE DEPARTMENT IMAGE =========="

                        IMAGE_TAG="build-${BUILD_NUMBER}"

                        sed -i "s|image: .*department-service:.*|image: ${ECR_REGISTRY}/${ECR_REPOSITORY}:${IMAGE_TAG}|" "${GITOPS_MANIFEST}"

                        echo "========== VERIFY UPDATED IMAGE =========="

                        grep "${ECR_REPOSITORY}:${IMAGE_TAG}" "${GITOPS_MANIFEST}"

                        echo "========== COMMIT GITOPS CHANGE =========="

                        git add "${GITOPS_MANIFEST}"

                        if git diff --cached --quiet; then
                            echo "No GitOps manifest changes detected."
                        else
                            git commit -m "Deploy department-service ${IMAGE_TAG}"
                        fi

                        echo "========== PREPARE GITHUB AUTHENTICATION =========="

                        AUTH_HEADER=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\\n')

                        echo "========== PUSH GITOPS MANIFEST =========="

                        git -c http.extraheader="AUTHORIZATION: basic ${AUTH_HEADER}" push origin HEAD:main

                        echo "GitOps manifest pushed successfully!"
                    '''
                }
            }
        }

        stage('Verify ArgoCD Deployment') {
            steps {
                sh '''
                    set -eu

                    echo "========== UPDATE EKS KUBECONFIG =========="

                    aws eks update-kubeconfig \
                        --region ${AWS_REGION} \
                        --name ${EKS_CLUSTER}

                    echo "========== WAIT FOR GITOPS DEPLOYMENT =========="

                    EXPECTED_IMAGE="${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}"

                    DEPLOYMENT_IMAGE=""

                    for attempt in $(seq 1 60); do

                        DEPLOYMENT_IMAGE=$(kubectl get deployment ${K8S_DEPLOYMENT} \
                            -n ${K8S_NAMESPACE} \
                            -o jsonpath="{.spec.template.spec.containers[?(@.name=='${K8S_CONTAINER}')].image}" \
                            2>/dev/null || true)

                        echo "Expected image: ${EXPECTED_IMAGE}"
                        echo "Current image:  ${DEPLOYMENT_IMAGE}"

                        if [ "$DEPLOYMENT_IMAGE" = "$EXPECTED_IMAGE" ]; then
                            echo "Expected image detected in Kubernetes!"
                            break
                        fi

                        if [ "$attempt" -eq 60 ]; then
                            echo "ERROR: ArgoCD deployment did not update to expected image."
                            exit 1
                        fi

                        sleep 10
                    done

                    echo "========== VERIFY KUBERNETES ROLLOUT =========="

                    kubectl rollout status \
                        deployment/${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        --timeout=300s

                    echo "========== DEPLOYMENT STATUS =========="

                    kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE}

                    echo "========== POD STATUS =========="

                    kubectl get pods \
                        -n ${K8S_NAMESPACE} \
                        -o wide

                    echo "========== SERVICE STATUS =========="

                    kubectl get service \
                        -n ${K8S_NAMESPACE}

                    echo "========== RUNNING IMAGE =========="

                    kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        -o jsonpath="{.spec.template.spec.containers[?(@.name=='${K8S_CONTAINER}')].image}"

                    echo ""

                    echo "ArgoCD deployment verification completed!"
                '''
            }
        }
    }

    post {
        success {
            echo 'DEPARTMENT SERVICE BUILD, TEST, SONARQUBE, SECURITY SCAN, ECR PUSH AND GITOPS DEPLOYMENT SUCCESSFUL!'
        }

        failure {
            echo 'DEPARTMENT SERVICE PIPELINE FAILED! Check Jenkins Console Output.'
        }

        always {
            echo 'Department service pipeline execution completed.'
        }
    }
}







