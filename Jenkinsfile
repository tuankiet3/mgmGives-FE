pipeline {
    agent { label 'linux-node' }

    tools {
        nodejs 'Node22'
    }

    environment {
        COMPOSE_FILE = 'docker-compose.yml'

        HOST_NAME = 'da-nang-internship-docker-local.dockerregistry.mgm-tp.com'

        NAMESPACE = 'com.mgmtp.da-nang-internship'
        GROUP_ID = 'com.mgmtp.gives'
        IMAGE_NAME = 'mgm-gives-fe'

        IMAGE_REPOSITORY = "${HOST_NAME}/${NAMESPACE}/${GROUP_ID}/${IMAGE_NAME}"
        IMAGE_TAG_PREFIX = "${(env.CHANGE_BRANCH ?: env.BRANCH_NAME).replace('/', '-')}"

        DOCKER_IMAGE_NAME = "${IMAGE_REPOSITORY}:${IMAGE_TAG_PREFIX}-${env.BUILD_NUMBER}"
        LATEST_TAG = "${IMAGE_REPOSITORY}:${IMAGE_TAG_PREFIX}-latest"

        REGISTRY = "https://${HOST_NAME}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Biome Check') {
            steps {
                sh 'npm run check'
            }
        }

        stage('Verify') {
            steps {
                sh 'npm run build'
            }
        }

        stage('Build') {
            when {
                expression { return isDeployableBranch() }
            }

            steps {
                sh """
                    docker build \
                    -f Dockerfile \
                    -t ${DOCKER_IMAGE_NAME} \
                    -t ${LATEST_TAG} \
                    .
                """

                sh "docker images | grep ${IMAGE_NAME}"
            }
        }

        stage('Push') {
            when {
                expression { return isDeployableBranch() }
            }

            steps {
                withDockerRegistry(
                    credentialsId: 'ci-user-artifactory-token',
                    url: "${REGISTRY}"
                ) {
                    sh "docker push ${DOCKER_IMAGE_NAME}"
                    sh "docker push ${LATEST_TAG}"
                }
            }
        }

        stage('Deploy') {
            when {
                expression { return isDeployableBranch() }
            }

            steps {
                echo 'Deploy stage is skipped because deployment server is not configured yet.'
            }
        }
    }

    post {
        success {
            echo 'Frontend CI/CD pipeline completed successfully.'
        }

        failure {
            echo 'Frontend CI/CD pipeline failed.'
        }
    }
}

def getCurrentBranch() {
    return env.CHANGE_BRANCH ?: env.BRANCH_NAME
}

def isDeployableBranch() {
    def branch = getCurrentBranch()
    def exactBranches = ['develop', 'master']

    return exactBranches.contains(branch) || branch.startsWith('release/')
}