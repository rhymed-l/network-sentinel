import { GlobalConfig } from '../../src/types'
import { Database } from './database'

/**
 * 配置管理器
 */
export class ConfigManager {
  private database: Database
  private config: GlobalConfig | null = null

  constructor(database: Database) {
    this.database = database
  }

  /**
   * 初始化配置
   */
  async initialize() {
    this.config = this.database.getConfig()
  }

  /**
   * 获取配置
   */
  getConfig(): GlobalConfig {
    if (!this.config) {
      this.config = this.database.getConfig()
    }
    return this.config
  }

  /**
   * 更新配置
   */
  async updateConfig(config: GlobalConfig) {
    this.config = config
    this.database.updateConfig(config)
  }

  /**
   * 获取特定配置项
   */
  get(key: keyof GlobalConfig): any {
    return this.getConfig()[key]
  }
}
